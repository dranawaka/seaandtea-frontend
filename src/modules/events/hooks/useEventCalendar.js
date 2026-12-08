import { getEventCalendar } from '../../../shared/config/api';
import { useAsync } from '../../thingstodo/hooks/useAsync';

export function useEventCalendar(month, type) {
  return useAsync((signal) => getEventCalendar(month, type, signal), [month, type || '']);
}
