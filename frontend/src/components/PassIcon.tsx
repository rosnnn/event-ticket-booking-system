interface PassIconProps {
  className?: string;
}

/**
 * Reusable 3D VIP Pass illustration replacing generic ticket icons.
 */
export function PassIcon({ className = 'h-5 w-5' }: PassIconProps) {
  return (
    <img
      src="/pass.png"
      alt=""
      aria-hidden="true"
      className={`inline-block shrink-0 object-contain select-none ${className}`}
    />
  );
}
