import { useState } from "react";
import "../css/christmas-background.css";

export const ChristmasBackground = () => {
  const [snowflakes] = useState(() =>
    Array.from({ length: 36 }, (_, index) => ({
      id: index,
      left: Math.random() * 100,
      delay: Math.random() * -18,
      duration: 12 + Math.random() * 14,
      size: 2 + Math.random() * 3,
      opacity: 0.3 + Math.random() * 0.55,
    })),
  );

  return (
    <div className="christmas-background" aria-hidden="true">
      <div className="christmas-background__day" />
      <div className="christmas-background__night" />
      <span className="christmas-background__sleigh" />
      <div className="christmas-background__snow">
        {snowflakes.map((flake) => (
          <span
            className="christmas-background__snowflake"
            key={flake.id}
            style={{
              left: `${flake.left}%`,
              animationDelay: `${flake.delay}s`,
              animationDuration: `${flake.duration}s`,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
            }}
          />
        ))}
      </div>
    </div>
  );
};
