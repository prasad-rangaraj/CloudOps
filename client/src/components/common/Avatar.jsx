import { getInitials } from '../../utils/formatters';

export const Avatar = ({ name, src, size = 'md', className = '' }) => {
  const sizes = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-7 w-7 text-xs',
    md: 'h-8 w-8 text-xs',
    lg: 'h-10 w-10 text-sm',
  };

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizes[size]} rounded-full object-cover border border-[white/[0.08]] ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizes[size]} inline-flex items-center justify-center rounded-full bg-gradient-to-br from-[#0A66FF] to-indigo-600 font-semibold text-white shrink-0 ${className}`}
      title={name}
    >
      {getInitials(name)}
    </div>
  );
};
