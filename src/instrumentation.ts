/** Au démarrage du serveur, puis toutes les heures : archive les événements passés depuis une semaine. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { closeDueEvents } = await import("./lib/event-archive");
  const run = () => closeDueEvents().catch((e) => console.error("[archive]", e));
  void run();
  setInterval(run, 3_600_000).unref();
}
