export const BrandLogo = ({ variant = 'compact', className = '' }) => {
  if (variant === 'full') {
    return (
      <img
        src="/cloudops-logo.png"
        alt="CloudOps — Detect. Collaborate. Resolve."
        className={`h-16 sm:h-20 w-auto object-contain ${className}`}
      />
    );
  }

  return (
    <img
      src="/cloudops-logo.png"
      alt="CloudOps"
      className={`h-9 sm:h-10 w-auto object-contain ${className}`}
    />
  );
};
