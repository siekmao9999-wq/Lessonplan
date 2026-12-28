import { BuilderElement, Document, IStylesOptions, OnOffElement } from 'docx';

/**
 * Elements inside <w:rPr> that come AFTER <w:noProof/> according to ECMA-376 CT_RPr schema order.
 */
const RPR_ELEMENTS_AFTER_NO_PROOF = new Set([
  'w:snapToGrid',
  'w:vanish',
  'w:webHidden',
  'w:color',
  'w:spacing',
  'w:w',
  'w:kern',
  'w:position',
  'w:sz',
  'w:szCs',
  'w:highlight',
  'w:u',
  'w:effect',
  'w:bdr',
  'w:shd',
  'w:fitText',
  'w:vertAlign',
  'w:rtl',
  'w:cs',
  'w:em',
  'w:lang',
  'w:eastAsianLayout',
  'w:specVanish',
  'w:oMath',
]);

function insertNoProofIntoRPr(rPrRoot: any[]): void {
  if (rPrRoot.some((c) => c && c.rootKey === 'w:noProof')) return;
  const noProofEl = new OnOffElement('w:noProof', true);
  const insertIdx = rPrRoot.findIndex((c) => c && RPR_ELEMENTS_AFTER_NO_PROOF.has(c.rootKey));
  if (insertIdx >= 0) {
    rPrRoot.splice(insertIdx, 0, noProofEl);
  } else {
    rPrRoot.push(noProofEl);
  }
}

function walkAndInjectNoProof(node: any, visited: Set<object>): void {
  if (!node || typeof node !== 'object' || visited.has(node)) return;
  visited.add(node);

  if (Array.isArray(node)) {
    for (const item of node) {
      walkAndInjectNoProof(item, visited);
    }
    return;
  }

  // Every Run / TextRun / SymbolRun instance has rootKey === 'w:r' and properties.root
  if (node.rootKey === 'w:r' && node.properties && Array.isArray(node.properties.root)) {
    insertNoProofIntoRPr(node.properties.root);
  }

  // Any explicit RunProperties node (including w:rPrDefault > w:rPr and style definitions)
  if (node.rootKey === 'w:rPr' && Array.isArray(node.root)) {
    insertNoProofIntoRPr(node.root);
  }

  for (const key of Object.keys(node)) {
    // Avoid infinite/upward back-references if any
    if (key === 'fileChild') continue;
    walkAndInjectNoProof(node[key], visited);
  }
}

/**
 * Default Word styles preset that disables spell-checking & grammar-checking
 * across the entire document (docDefaults + Normal style).
 */
export function buildNoProofStyles(opts?: {
  font?: string;
  size?: number;
  color?: string;
  extraStyles?: IStylesOptions;
}): IStylesOptions {
  const font = opts?.font ?? 'Khmer OS Siemreap';
  const size = opts?.size ?? 22;
  const color = opts?.color;

  return {
    ...opts?.extraStyles,
    default: {
      ...opts?.extraStyles?.default,
      document: {
        ...opts?.extraStyles?.default?.document,
        run: {
          font,
          size,
          ...(color ? { color } : {}),
          ...opts?.extraStyles?.default?.document?.run,
          noProof: true,
        },
      },
    },
    paragraphStyles: [
      {
        id: 'Normal',
        name: 'Normal',
        run: {
          font,
          size,
          ...(color ? { color } : {}),
          noProof: true,
        },
      },
      ...(opts?.extraStyles?.paragraphStyles ?? []),
    ],
  };
}

/**
 * Applies Word proofing suppression to EVERY part of a docx Document:
 * 1. Injects <w:hideSpellingErrors/>, <w:hideGrammaticalErrors/>, and <w:proofState w:spelling="clean" w:grammar="clean"/>
 *    into word/settings.xml in valid ECMA-376 CT_Settings order.
 * 2. Recursively adds <w:noProof/> to every TextRun/Run and style w:rPr across every section,
 *    page, table, header, and footer so Microsoft Word never displays red or blue underlines.
 */
export function applyNoProofToDocx(doc: Document): Document {
  try {
    const settingsRoot = (doc.Settings as unknown as { root?: any[] })?.root;
    if (Array.isArray(settingsRoot)) {
      const hasHideSpell = settingsRoot.some((el) => el?.rootKey === 'w:hideSpellingErrors');
      const hasHideGrammar = settingsRoot.some((el) => el?.rootKey === 'w:hideGrammaticalErrors');
      const hasProofState = settingsRoot.some((el) => el?.rootKey === 'w:proofState');

      const toInsert: any[] = [];
      if (!hasHideSpell) toInsert.push(new OnOffElement('w:hideSpellingErrors', true));
      if (!hasHideGrammar) toInsert.push(new OnOffElement('w:hideGrammaticalErrors', true));
      if (!hasProofState) {
        toInsert.push(
          new BuilderElement({
            name: 'w:proofState',
            attributes: {
              spelling: { key: 'w:spelling', value: 'clean' },
              grammar: { key: 'w:grammar', value: 'clean' },
            },
          })
        );
      }

      if (toInsert.length > 0) {
        const anchorIdx = settingsRoot.findIndex(
          (el) =>
            el?.rootKey === 'w:trackRevisions' ||
            el?.rootKey === 'w:documentProtection' ||
            el?.rootKey === 'w:defaultTabStop' ||
            el?.rootKey === 'w:compat'
        );
        settingsRoot.splice(anchorIdx >= 0 ? anchorIdx : settingsRoot.length, 0, ...toInsert);
      }
    }

    walkAndInjectNoProof(doc, new Set<object>());
  } catch (err) {
    console.warn('Could not apply Word noProof settings:', err);
  }
  return doc;
}

/**
 * WordprocessingML XML & CSS snippets for HTML-based .doc exports (application/msword)
 * to hide all red spell-check and blue grammar underlines across every page.
 */
export const WORD_HTML_PROOFING_XML = `
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:HideSpellingErrors/>
          <w:HideGrammaticalErrors/>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml>
      <![endif]-->`;

export const WORD_HTML_NO_PROOF_CSS = `
        body, p, div, span, td, th, li, h1, h2, h3, h4, strong, em, b, i, u {
          mso-no-proof: yes;
        }`;
