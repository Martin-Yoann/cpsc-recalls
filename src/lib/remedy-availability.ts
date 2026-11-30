import { RemedyType, type Remedy } from '@/types';

/** Only confirmed consumer options are offered for new applications. */
export function isConsumerRemedyAvailable(remedy: Pick<Remedy, 'type'>): boolean {
  return remedy.type === RemedyType.REPLACEMENT;
}
