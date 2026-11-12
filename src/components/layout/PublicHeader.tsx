"use client";

import { Navbar } from "./Navbar";

export interface PublicHeaderProps {
  transparentAtTop?: boolean;
}

export function PublicHeader({ transparentAtTop }: PublicHeaderProps) {
  return <Navbar />;
}
