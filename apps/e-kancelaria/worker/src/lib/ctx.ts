/** Część ExecutionContext, której potrzebują handlery: przekazywana jawnie, nie przez env. */
export type KontekstWykonania = Pick<ExecutionContext, "waitUntil">;
