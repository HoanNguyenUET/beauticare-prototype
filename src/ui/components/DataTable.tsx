import type { ReactNode } from "react";

export type DataTableColumn<T> = {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
};

export type DataTableProps<T> = {
  caption: string;
  columns: Array<DataTableColumn<T>>;
  rows: T[];
  getRowKey: (row: T) => string;
  emptyText?: string;
};

export function DataTable<T>({
  caption,
  columns,
  emptyText = "Chưa có dữ liệu",
  getRowKey,
  rows
}: DataTableProps<T>) {
  if (rows.length === 0) {
    return <p className="ui-table-empty">{emptyText}</p>;
  }

  return (
    <div className="ui-table-wrap">
      <table className="ui-table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={getRowKey(row)}>
              {columns.map((column) => (
                <td key={column.key}>{column.render(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type DataListItem = {
  id: string;
  title: string;
  description?: string;
  meta?: ReactNode;
  action?: ReactNode;
};

export type DataListProps = {
  items: DataListItem[];
  emptyText?: string;
};

export function DataList({ emptyText = "Chưa có dữ liệu", items }: DataListProps) {
  if (items.length === 0) {
    return <p className="ui-table-empty">{emptyText}</p>;
  }

  return (
    <ul className="ui-list">
      {items.map((item) => (
        <li className="ui-list__item" key={item.id}>
          <div>
            <p className="ui-list__title">{item.title}</p>
            {item.description ? <p className="ui-list__description">{item.description}</p> : null}
            {item.meta ? <div className="ui-list__meta">{item.meta}</div> : null}
          </div>
          {item.action ? <div className="ui-list__action">{item.action}</div> : null}
        </li>
      ))}
    </ul>
  );
}
