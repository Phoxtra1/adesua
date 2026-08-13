import logo from "@/assets/adesua-logo.png";

export function PlatformLoader({
  size = 64,
  label = "Loading Adesua...",
  className = "",
}: {
  size?: number;
  label?: string;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center justify-center p-6 text-center ${className}`}>
      <div className="relative flex items-center justify-center">
        {/* Outer glowing pulsing aura */}
        <div
          className="absolute rounded-full bg-emerald-500/20 blur-xl animate-pulse"
          style={{ width: size * 1.6, height: size * 1.6 }}
        />

        {/* Orbiting spinner ring */}
        <div
          className="absolute rounded-full border-2 border-transparent border-t-emerald-500 border-r-action animate-spin"
          style={{ width: size * 1.35, height: size * 1.35, animationDuration: "1.2s" }}
        />

        {/* Inner logo icon */}
        <div
          className="relative flex items-center justify-center overflow-hidden rounded-full border border-card/60 bg-card p-1 shadow-lg"
          style={{ width: size, height: size }}
        >
          <img
            src={logo}
            alt="Adesua platform loader"
            className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
          />
        </div>
      </div>

      {label && (
        <p className="mt-4 text-xs font-medium tracking-wide text-muted-foreground animate-pulse">
          {label}
        </p>
      )}
    </div>
  );
}
