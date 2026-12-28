---
name: khmer-exam-builder
description: >
  Generates complete MoEYS-aligned Cambodian exam papers for all grade levels (Grades 1–12)
  and all subjects, including Primary, Lower Secondary, and Upper Secondary (Science & Social tracks).
  Produces an exam paper, step-by-step answer key with grading rubrics, an 11-column specification
  blueprint, and Bloom's Taxonomy / optional PISA scenario items.
---

# Khmer MoEYS Exam Paper Builder Skill

Use this skill whenever creating, reviewing, or exporting a structured Khmer exam paper for any grade (Grades 1–12) and any MoEYS subject.

## 1. Education Levels & Tracks
- **បឋមសិក្សា (Primary, Grades 1–6)**:
  - Keep Khmer phrasing simple, friendly, and age-appropriate.
  - Core subjects: ភាសាខ្មែរ, គណិតវិទ្យា, វិទ្យាសាស្ត្រ, សិក្សាសង្គម, ភាសាអង់គ្លេស (Grades 4–6).
  - Recommended totals: 10–50 points, 30–60 minutes.
- **អនុវិទ្យាល័យ (Lower Secondary, Grades 7–9)**:
  - Core subjects: គណិតវិទ្យា, ភាសាខ្មែរ, រូបវិទ្យា, គីមីវិទ្យា, ជីវវិទ្យា, ផែនដីវិទ្យា, ភូមិវិទ្យា, ប្រវត្តិវិទ្យា, សីលធម៌-ពលរដ្ឋ, ភាសាអង់គ្លេស, ព័ត៌មានវិទ្យា, គេហវិទ្យា.
  - Recommended totals: 50–100 points, 60–120 minutes.
  - Supports optional PISA-style real-world context questions (Grades 7–9).
- **វិទ្យាល័យ (Upper Secondary, Grades 10–12)**:
  - Tracks: `វិទ្យាសាស្ត្រ` (Science) and `វិទ្យាសាស្ត្រសង្គម` (Social Science) for Grades 11–12; `ទូទៅ` for Grade 10.
  - Respect track boundaries strictly (e.g., avoid complex numbers / differential equations / 3D space geometry in Social Science Mathematics).
  - Recommended totals: 75–125 points, 90–150 minutes.
  - Supports optional PISA-style items for Grades 10–11.

## 2. Standard 4-Part Output Package
1. **វិញ្ញាសាប្រឡង (Exam Paper)**:
   - Official MoEYS header, school name, exam title, academic year, grade/track, subject, duration, total score, candidate instructions.
   - Grouped sections: MCQ (`ក, ខ, គ, ឃ`), Essay/Problem Solving (`I., II., III., ...` with sub-items `ក., ខ., គ.`), and optional PISA scenario section.
2. **អត្រាកំណែ និងចម្លើយលម្អិត (Answer Key & Rubric)**:
   - Step-by-step solutions with inline score markers `(ពិន្ទុ ...)` and clear final conclusions `ដូចនេះ ...`.
   - Subject-specific standards:
     - Math/Physics/Chemistry: LaTeX `$...$`, single-line expressions, SI units, balanced chemical equations.
     - Khmer Literature: clear outline (សេចក្តីផ្តើម / តួសេចក្តី / សេចក្តីបញ្ចប់), vocabulary/grammar accuracy, grading rubric tiers.
     - Social Sciences (History/Geography/Civics): factual dates/regions, cause-and-effect points, structured explanation criteria.
     - English: clear grammar/reading/writing rubric with sample answers.
3. **តារាងកំណត់គម្រោងលម្អិត ១១ ជួរឈរ (MoEYS Blueprint)**:
   - Columns: code, order, domain, chapter/lesson, learning outcome, curriculum alignment, format, Bloom cognitive level, difficulty, duration, points.
   - **Hard invariant**: `sum(points) === totalScore` and `sum(durationMinutes) === durationMinutes`.
4. **ប័ណ្ណសំណួរ និងកំហុសញឹកញាប់ (Question Cards & Misconceptions)**:
   - Include common student mistakes (`studentMistakeSolutions`) and distractor explanations for MCQ items.

## 3. Difficulty & Bloom Balance Presets
- `standard`: Easy 30%, Medium 50%, Hard 20%.
- `easy`: Easy 75%, Medium 25%, Hard 0%.
- `medium`: Easy 20%, Medium 65%, Hard 15%.
- `hard`: Easy 10%, Medium 30%, Hard 60%.
- `advanced` (NGS / Bac II prep): Easy 15%, Medium 45%, Hard 40%.

## 4. Official MoEYS / NGS Reference Model Blueprints
When generating exams aligned with the attached official reference PDFs, follow the matching blueprint, point split, and authentic presentation style:

1. **Grade 4 Primary Math Homework / Test (`primary-g4-math-homework`) — បឋមសិក្សា (គម្រូស្កេន)**:
   - 45 min, 50 pts, 4 clear sections: **I. Unit Conversion MCQ `10 pts`** (2×5 on `kg ↔ g`) · **II. Column Addition & Subtraction `15 pts`** (5×3, 4–5 digit numbers) · **III. Draw Geometric Shapes `10 pts`** (`ក.` square, `ខ.` rectangle, `គ.` triangle) · **IV. Cross-Subtraction Grid `15 pts`** (`ក. ខ.`, 2×2 horizontal & vertical subtraction table with `ប្រមាណវិធី` area).
2. **Grade 6→7 NGS Placement (`ngs-g6-g7-placement`) — វិទ្យាល័យព្រះយុគន្ធរ (NGS)**:
   - Diagnostic MCQ-only (60 min, 100 pts model; 2-column layout with 2×2 `ក, ខ, គ, ឃ` grid).
3. **Grade 7 NGS Semester 2 (`ngs-skun-g7-sem2`) — វិទ្យាល័យ ហ៊ុន សែន ស្គន់ (NGS)**:
   - 120 min, 80 pts (+20 pts monthly/activity note = 100 pts): **I. MCQ `20 pts`** (4×5) · **II. Written `40 pts`** (10+10+20) · **III. PISA `20 pts`**.
4. **Grade 11 Science Monthly Nov Full Package (`skun-g11-sci-nov-full`) — វិទ្យាល័យ ហ៊ុន សែន ស្គន់**:
   - 150 min, 125 pts, 10 items (**I. MCQ `25 pts`**: 8+7+10 · **II. Written `100 pts`**: 7+10+21+10+10+21+21).
   - Full 4-part standard: Pacing table + 11-column Blueprint + Question Cards (codes `M11-1-1-4`, `M11-8-1-2`, etc., distractor misconception analysis, tiered rubrics `0,2,6,7` / `0,2,5,10` / `0,2,10,15,21`, `របៀបទី១`/`របៀបទី២` alternative solutions) + printable 2-page exam paper with `□` MCQ checkboxes.
5. **Grade 12 Social Monthly Dec Mixed (`skun-g12-social-dec`) — វិទ្យាល័យ ហ៊ុន សែន ស្គន់**:
   - 90 min, 75 pts, 4-section mixed format: **I. MCQ `15 pts`** (3×5) · **II. Fill-in-the-blank `25 pts`** (5×5 algebraic identities & parabola) · **III. Limits `20 pts`** (A–D) · **IV. Parabola `15 pts`** (10+5).
6. **Grade 12 Social Semester 1 (`skun-g12-social-sem1`) — វិទ្យាល័យ ហ៊ុន សែន ស្គន់**:
   - 90 min, 75 pts, 5 written items (`20 / 7 / 8 / 15 / 25`: Limits, Continuity, Derivative at `x0`, Ellipse, Rational Function).
7. **Grade 12 Social Monthly March (`skun-g12-social-march`) — វិទ្យាល័យ ហ៊ុន សែន ស្គន់**:
   - 90 min, 75 pts, 5 written items (`20 / 7 / 8 / 15 / 25`: Limits A–D, Primitive with `F(0)=5`, Integrals A–B, Ellipse, Rational Function).
8. **Grade 12 Social Semester 2 (`skun-g12-social-sem2`) — វិទ្យាល័យ ហ៊ុន សែន ស្គន់**:
   - 90 min, 75 pts, 5 written items (`12 / 12 / 10 / 11 / 30`: Limits A–C, Integrals A–C, Probability, **Hyperbola**, Rational Function).
9. **Grade 12 BacII Social (`bacii-g12-social`) — ក្រសួងអប់រំ យុវជន និងកីឡា (២០១២–២០២៥)**:
   - 150 min, 75 pts, 5 written items (`15 / 10 / 10 / 10 / 30`: Limits, Integrals/ODE, Probability, Conics, Rational Function).
   - Answer key (`សម្រាយបញ្ជាក់`): step-by-step derivations + **boxed `ដូចនេះ៖ ...` conclusions**.

### Official Exam Slip Header, Question Card & Rubric Standards
- 3-column top block: Ministry/School & Proctor signatures (`ហត្ថលេខាអនុរក្ស`) | Exam session, Center, Candidate Name, DOB & Signature | Room (`លេខបន្ទប់`), Desk (`លេខតុ`), & `អក្សរសម្ងាត់` box.
- Dashed scissor cut-line with zero-mark warning for identifying marks on the paper.
- Below cut-line: circular `__/totalScore` score stamp, Exam Title/Subject/Grade/Track/Duration/Total Score, second `អក្សរសម្ងាត់` box, and `ប្រធាន` heading.
- MCQ items use square checkboxes (`□ ក. □ ខ. □ គ. □ ឃ.`) in a clean 2×2 grid.
- Question Cards include `គោលបំណងនៃសំណួរ`, progressive tiered scoring (`ការដាក់ពិន្ទុ`), distractor misconception notes, and alternative solutions (`របៀបទី១` / `របៀបទី២`) where applicable.


