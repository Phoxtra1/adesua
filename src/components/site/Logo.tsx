import { Link } from "react-router-dom";
import logo from "@/assets/adesua-logo.png";

export function Logo({
  size = 40,
  withText = true,
  to = "/",
}: {
  size?: number;
  withText?: boolean;
  to?: string;
}) {
  return (
    <Link to={to} className="flex items-center gap-2.5">
      <img
        src={logo}
        alt="Adesua logo"
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="rounded-full object-cover"
      />
      {withText && (
        <span className="display text-xl font-semibold leading-none">
          Adesua
        </span>
      )}
    </Link>
  );
}
