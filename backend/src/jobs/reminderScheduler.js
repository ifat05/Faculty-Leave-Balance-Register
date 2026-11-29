const {
  dispatchDueReminders,
  recoverStaleLocks,
} = require('../services/reminder.service');
const { reconcileUnappliedAbsences } = require('../services/absence.service');

let schedulerInterval = null;
let reconciliationInterval = null;
let isDispatching = false;
let isReconciling = false;

/**
 * Executes a single scheduler tick:
 * 1. Recovers any stale dispatch locks (>10m).
 * 2. Dispatches pending reminders whose scheduledAt <= now.
 */
const runSchedulerTick = async () => {
  if (isDispatching) {
    return { skipped: true, reason: 'PREVIOUS_TICK_STILL_RUNNING' };
  }

  isDispatching = true;
  try {
    const recovered = await recoverStaleLocks();
    const dispatched = await dispatchDueReminders();
    return { skipped: false, recovered, dispatched };
  } catch (err) {
    console.error('❌ [Scheduler Error] Exception during reminder dispatch tick:', err);
    return { error: err.message };
  } finally {
    isDispatching = false;
  }
};

/**
 * Executes a single reconciliation tick:
 * Sweeps all UNAPPLIED absences and checks for matching leave applications.
 */
const runReconciliationTick = async () => {
  if (isReconciling) {
    return { skipped: true, reason: 'PREVIOUS_RECONCILIATION_STILL_RUNNING' };
  }

  isReconciling = true;
  try {
    const resolved = await reconcileUnappliedAbsences();
    if (resolved > 0) {
      console.log(`🔄 [Reconciliation] Resolved ${resolved} unapplied absences with matching leave applications.`);
    }
    return { skipped: false, resolved };
  } catch (err) {
    console.error('❌ [Reconciliation Error] Exception during periodic reconciliation:', err);
    return { error: err.message };
  } finally {
    isReconciling = false;
  }
};

/**
 * Starts background scheduler timers:
 * - Dispatch tick: runs every 60 seconds (with initial immediate run).
 * - Periodic reconciliation: runs every 15 minutes.
 */
const startScheduler = (dispatchIntervalMs = 60000, reconcileIntervalMs = 15 * 60 * 1000) => {
  if (schedulerInterval || reconciliationInterval) {
    console.log('⚠️ [Scheduler] Background timers are already active.');
    return;
  }

  console.log(`⏱️ [Scheduler] Starting reminder scheduler (tick: ${dispatchIntervalMs / 1000}s, reconcile: ${reconcileIntervalMs / 60000}m)`);

  // Execute immediate startup check
  runSchedulerTick();

  schedulerInterval = setInterval(runSchedulerTick, dispatchIntervalMs);
  reconciliationInterval = setInterval(runReconciliationTick, reconcileIntervalMs);
};

/**
 * Stops background scheduler timers cleanly (for server shutdown or testing).
 */
const stopScheduler = () => {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
  }
  if (reconciliationInterval) {
    clearInterval(reconciliationInterval);
    reconciliationInterval = null;
  }
  console.log('🛑 [Scheduler] Stopped background reminder timers cleanly.');
};

module.exports = {
  startScheduler,
  stopScheduler,
  runSchedulerTick,
  runReconciliationTick,
};
