import { PlaceholderPage } from '../../components/layout/placeholder-page';
import { en } from '../../messages/en';

export default async function SearchPlaceholderPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = typeof params['q'] === 'string' ? params['q'] : '';
  const category = typeof params['category'] === 'string' ? params['category'] : '';
  const location = typeof params['location'] === 'string' ? params['location'] : '';
  const summaryParts = [
    query ? `q="${query}"` : '',
    category ? `category="${category}"` : '',
    location ? `location="${location}"` : '',
  ].filter(Boolean);

  return (
    <PlaceholderPage
      title={en.header.searchSubmitLabel}
      detail={
        summaryParts.length > 0
          ? `${en.common.placeholderNotice} (${summaryParts.join(', ')})`
          : en.common.placeholderNotice
      }
    />
  );
}
