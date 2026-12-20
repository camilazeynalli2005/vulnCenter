import type { ReactNode } from 'react';

export function PageHeading({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading flex items-end justify-between gap-5"><div className="page-title-wrap"><h1>{title}</h1><p className="page-description">{description}</p></div>{action}</div>;
}
