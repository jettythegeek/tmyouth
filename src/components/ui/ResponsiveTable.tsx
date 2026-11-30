import * as React from "react";
import { Reveal } from "@/components/animate-ui";

export interface ResponsiveTableColumn<T> {
  key: string;
  header: string;
  render: (row: T, index: number) => React.ReactNode;
  className?: string;
  headerClassName?: string;
}

export interface ResponsiveTableProps<T> {
  caption: string;
  columns: ResponsiveTableColumn<T>[];
  data: T[];
  getRowKey: (row: T, index: number) => string;
  emptyState?: React.ReactNode;
  srOnlyCaption?: boolean;
  className?: string;
}

export function ResponsiveTable<T>({
  caption,
  columns,
  data,
  getRowKey,
  emptyState,
  srOnlyCaption = false,
  className = "",
}: ResponsiveTableProps<T>) {
  const captionId = React.useId();

  if (data.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  const labelStyle = columns.reduce<Record<string, string>>((acc, column, idx) => {
    acc[`--label-${idx + 1}`] = JSON.stringify(column.header);
    return acc;
  }, {});

  return (
    <Reveal offset={12} className={["table-container", className].filter(Boolean).join(" ")}>
      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className="table-wrapper"
      >
        <table style={labelStyle as React.CSSProperties}>
          <caption
            id={captionId}
            className={
              srOnlyCaption
                ? "sr-only"
                : "px-4 py-3 text-left font-display text-sm font-semibold text-forest-dark border-b border-border bg-surface"
            }
          >
            {caption}
          </caption>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col" className={column.headerClassName}>
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, rowIndex) => (
              <tr key={getRowKey(row, rowIndex)}>
                {columns.map((column, colIndex) =>
                  colIndex === 0 ? (
                    <th key={column.key} scope="row" className={column.className}>
                      {column.render(row, rowIndex)}
                    </th>
                  ) : (
                    <td key={column.key} className={column.className}>
                      {column.render(row, rowIndex)}
                    </td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Reveal>
  );
}
