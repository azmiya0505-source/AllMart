import { PlaceholderPage } from '../../../components/layout/placeholder-page';
import { HEADER_CATEGORIES } from '../../../lib/mock-header-data';
import { en } from '../../../messages/en';

export default async function CategoryPlaceholderPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const matched = HEADER_CATEGORIES.find((item) => item.slug === slug);
  const title = matched !== undefined ? en.categories[matched.slug] : slug;
  return <PlaceholderPage title={title} />;
}
