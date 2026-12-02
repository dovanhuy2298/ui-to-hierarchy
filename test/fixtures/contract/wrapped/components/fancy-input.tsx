import React, { forwardRef } from "react";

const FancyInput = forwardRef<HTMLInputElement, {}>(function FancyInput(props, ref) {
  return <input ref={ref} className="fancy" />;
});

export { FancyInput };
