import { getEventDetail } from '../../../shared/config/api';
import { useAsync } from '../../thingstodo/hooks/useAsync';

export function useEvent(slug) {
  return useAsync((signal) => getEventDetail(slug, signal), [slug]);
}
