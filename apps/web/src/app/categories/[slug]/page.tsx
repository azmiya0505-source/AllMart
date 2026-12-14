import { PlaceholderPage } from '../../../components/layout/placeholder-page';
import { HEADER_CATEGORIES } from '../../../lib/mock-header-data';

export default async function CategoryPlaceholderPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const matched = HEADER_CATEGORIES.find((item) => item.slug === slug);
  return <PlaceholderPage title={matched?.label ?? slug} />;
}
