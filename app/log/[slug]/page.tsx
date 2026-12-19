import { redirect } from 'next/navigation';

export default async function LogEntryRedirectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug) {
    redirect(`/projects/${encodeURIComponent(slug)}`);
  }
  redirect('/log');
}
