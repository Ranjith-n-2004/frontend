import { ApiResult } from '../services/apiClient';
import { DataState } from '../types/fleet';

export function resolveDataState<T>(
  loading: boolean,
  result: ApiResult<T> | null,
  isEmptyCheck?: (data: T) => boolean,
): DataState {
  if (loading) return 'loading';
  if (!result) return 'offline';
  if (!result.ok) {
    if (
      result.errorKind === 'not_configured' ||
      result.errorKind === 'network' ||
      result.errorKind === 'timeout'
    ) {
      return 'offline';
    }
    return 'error';
  }
  if (result.data === null) return 'empty';
  if (Array.isArray(result.data) && result.data.length === 0) return 'empty';
  if (isEmptyCheck && isEmptyCheck(result.data)) return 'empty';
  return 'success';
}
