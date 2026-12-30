import React from "react";

// Both themes use the same transparent wordmark. Only the text changes contrast.
export function Brand({
  size = "normal",
}: {
  size?: "small" | "normal" | "large";
}) {
  return (
    <div className={"gx-logo gx-" + size}>
      <img src="genx-link.png" alt="GenX Link" width="2172" height="724" />
    </div>
  );
}
