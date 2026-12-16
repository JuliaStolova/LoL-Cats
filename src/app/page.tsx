import { redirect } from 'next/navigation';

/** The home page is the Draft Lab. */
export default function Home() {
  redirect('/draft');
}
