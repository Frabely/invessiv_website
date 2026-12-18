import type { Dispatch, SetStateAction } from "react";

/** View preferences owned by the project while its panels unmount. */
export type ProjectAreaState<T> = readonly [T, Dispatch<SetStateAction<T>>];
