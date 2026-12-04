import { redirect } from 'next/navigation';

/** There is no home screen: the app opens on the Personal workspace. */
export default function Home() {
  redirect('/personal');
}
