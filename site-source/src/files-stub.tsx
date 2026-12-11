import React from 'react';

export function FileRouter({ children }: { children?: React.ReactNode }) {
  return <>{children}</>;
}

export function FileCard({
  children,
  className,
  lang,
}: {
  children?: React.ReactNode;
  className?: string;
  lang?: string;
}) {
  return (
    <div className={className ? `file-card ${className}` : 'file-card'} lang={lang}>
      {children}
    </div>
  );
}

export default { FileRouter, FileCard };
