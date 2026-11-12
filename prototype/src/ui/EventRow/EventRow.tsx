import { ListRow } from '../ListRow/ListRow'

export function EventRow({ title, subtitle }: { title: string; subtitle: string }) {
  return <ListRow title={title} subtitle={subtitle} leading={<span className="evbar" aria-hidden="true" />} />
}
