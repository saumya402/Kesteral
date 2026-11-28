export const strategyStageDefinitions = {
  solution: {
    operation: 'strategy_solution',
    providerOperation: 'solution_blueprint',
    complete: idea => Boolean(idea.buildVsBuy?.options?.length),
    generate: (provider, context) => provider.generateSolutionBlueprint(context),
    apply: (idea, value) => { idea.buildVsBuy = value.buildVsBuy; }
  },
  pilot: {
    operation: 'strategy_pilot',
    providerOperation: 'pilot_plan',
    complete: idea => Boolean(idea.pilotPlan?.hypothesis),
    generate: (provider, context) => provider.generatePilotPlan(context),
    apply: (idea, value) => { idea.pilotPlan = value.pilotPlan; }
  },
  brief: {
    operation: 'strategy_brief',
    providerOperation: 'meeting_brief',
    complete: idea => Boolean(idea.meetingBrief?.companySummary),
    generate: (provider, context) => provider.generateMeetingBrief(context),
    apply: (idea, value) => { idea.meetingBrief = {...value.meetingBrief, updatedAt: new Date()}; }
  }
};

export function requestedStrategyStages(stage = 'all') {
  return stage === 'all' ? ['solution', 'pilot', 'brief'] : [stage];
}

export async function runStrategyStages({
  idea,
  report,
  provider,
  audience = 'Business owner',
  stage = 'all',
  regenerate = false,
  start = async (_name, current) => current,
  save = current => current.save(),
  finish = async () => {},
  fail = async () => {}
}) {
  const completed = [], failures = [], skipped = [];
  for (const name of requestedStrategyStages(stage)) {
    const definition = strategyStageDefinitions[name];
    const force = regenerate && stage === name;
    if (definition.complete(idea) && !force) { skipped.push(name); continue; }
    try {
      const locked = await start(name, idea);
      if (!locked) {
        failures.push({stage:name, operation:definition.providerOperation, code:'GENERATION_IN_PROGRESS'});
        continue;
      }
      idea = locked;
      const value = await definition.generate(provider, {idea, report, audience});
      definition.apply(idea, value);
      await save(idea, name);
      await finish(name);
      completed.push(name);
    } catch (error) {
      await fail(name, error);
      failures.push({stage:name, operation:error.operation || definition.providerOperation, code:error.code || 'GENERATION_ERROR'});
    }
  }
  return {idea, completed, failures, skipped};
}
