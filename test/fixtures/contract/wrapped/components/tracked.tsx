import React from "react";
import { instrument } from "../lib/hoc";

function TrackedInner() {
  return <p>tracked</p>;
}

export const Tracked = instrument(TrackedInner);
