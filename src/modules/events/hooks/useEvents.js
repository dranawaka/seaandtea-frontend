import { listEvents } from '../../../shared/config/api';
import { useAsync } from '../../thingstodo/hooks/useAsync';

export function useEvents(params) {
  return useAsync((signal) => listEvents(params, signal), [JSON.stringify(params)]);
}
