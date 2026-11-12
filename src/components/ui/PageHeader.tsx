import React from "react";

export interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  titleAccent?: string;
  subtitle?: string;
  action?: React.ReactNode;
  align?: "left" | "center";
  className?: string;
}

export function PageHeader({
  eyebrow,
  title,
  titleAccent,
  subtitle,
  action,
  align = "left",
  className = "",
}: PageHeaderProps) {
  const isCenter = align === "center";

  return (
    <div
      className={`mb-8 sm:mb-10 ${
        isCenter
          ? "text-center max-w-3xl mx-auto"
          : "flex flex-col md:flex-row md:items-end justify-between gap-4"
      } ${className}`}
    >
      <div className={isCenter ? "" : "max-w-2xl"}>
        {eyebrow && (
          <div className="text-xs sm:text-[13px] font-bold tracking-[0.2em] uppercase text-[#2C4868] mb-2 sm:mb-3">
            {eyebrow}
          </div>
        )}
        <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-tight text-[#002050] leading-[1.12]">
          {title}
          {titleAccent && (
            <>
              <br className="hidden sm:inline" />{" "}
              <span className="text-[#F26A21]">{titleAccent}</span>
            </>
          )}
        </h1>
        {subtitle && (
          <p className="mt-3 text-sm sm:text-base text-[#44546C] leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {action && !isCenter && (
        <div className="flex-shrink-0 flex items-center gap-3 pt-2 md:pt-0">
          {action}
        </div>
      )}
    </div>
  );
}
