import type {Metadata} from 'next';
import { FirebaseProvider } from '@/components/FirebaseProvider';
import './globals.css'; // Global styles

export const metadata: Metadata = {
  title: 'ប្រព័ន្ធបង្កើតកិច្ចតែងការបង្រៀន AI - KrouPlan',
  description: 'ប្រព័ន្ធបង្កើតកិច្ចតែងការបង្រៀនស្វ័យប្រវត្តិតាមស្តង់ដារ ៥ ជំហានរបស់ក្រសួងអប់រំ យុវជន និងកីឡា ជាមួយការកែសម្រួលនិងទាញយកជា HTML ភ្លាមៗ',
  openGraph: {
    title: 'ប្រព័ន្ធបង្កើតកិច្ចតែងការបង្រៀន AI - KrouPlan',
    description: 'ប្រព័ន្ធបង្កើតកិច្ចតែងការបង្រៀនស្វ័យប្រវត្តិតាមស្តង់ដារ ៥ ជំហានរបស់ក្រសួងអប់រំ យុវជន និងកីឡា ជាមួយការកែសម្រួលនិងទាញយកជា HTML ភ្លាមៗ',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ប្រព័ន្ធបង្កើតកិច្ចតែងការបង្រៀន AI - KrouPlan',
    description: 'ប្រព័ន្ធបង្កើតកិច្ចតែងការបង្រៀនស្វ័យប្រវត្តិតាមស្តង់ដារ ៥ ជំហានរបស់ក្រសួងអប់រំ យុវជន និងកីឡា ជាមួយការកែសម្រួលនិងទាញយកជា HTML ភ្លាមៗ',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="km" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <FirebaseProvider>{children}</FirebaseProvider>
      </body>
    </html>
  );
}
