const round=(value,places=2)=>{const factor=10**places;return Math.round((value+Number.EPSILON)*factor)/factor};
const known=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0;
const percent=value=>known(value)&&value<=100;

export function calculateCostBenefit(v){
  for(const [key,value] of Object.entries(v))if(!known(value))throw new Error(`${key} must be a non-negative number`);
  if(!percent(v.timeSavedPercent))throw new Error('timeSavedPercent must be at most 100');
  const hours=v.tasksPerMonth*v.minutesPerTask/60*(v.timeSavedPercent/100),capacity=hours*v.hourlyCost,net=capacity-v.monthlyOperatingCost,payback=net>0?v.implementationCost/net:null;
  return{monthlyHoursSaved:round(hours),monthlyCapacityValue:round(capacity),netMonthlyBenefit:round(net),paybackMonths:payback===null?null:round(payback)};
}

export function calculateImpact({baseline={},scenario={},costs={}}={}){
  const errors=[];
  for(const [group,values] of Object.entries({baseline,scenario,costs}))for(const [key,value] of Object.entries(values||{})){if(value!==null&&value!==undefined&&value!==''&&!known(value))errors.push(`${group}.${key} must be a non-negative number`)}
  if(['conversionRate','grossMargin','qualifiedRate','responseImprovementPercent','timeSavedPercent'].some(key=>scenario[key]!=null&&!percent(scenario[key])))errors.push('Percentages must be between 0 and 100');
  if(baseline.conversionRate!=null&&!percent(baseline.conversionRate))errors.push('baseline.conversionRate must be between 0 and 100');
  if(errors.length)throw new Error(errors.join('; '));
  const baselineQualified=valueOrUnknown(baseline.qualifiedEnquiries),baselineConversion=valueOrUnknown(baseline.conversionRate),revenuePerCustomer=valueOrUnknown(baseline.averageRevenuePerCustomer),grossMargin=valueOrUnknown(baseline.grossMargin);
  const baselineCustomers=both(baselineQualified,baselineConversion)?baselineQualified*baselineConversion/100:null;
  const baselineRevenue=both(baselineCustomers,revenuePerCustomer)?baselineCustomers*revenuePerCustomer:null;
  const projectedQualified=baselineQualified==null?null:baselineQualified+(valueOrUnknown(scenario.additionalQualifiedEnquiries)||0);
  const projectedConversion=scenario.conversionRate==null?baselineConversion:scenario.conversionRate;
  const projectedCustomers=both(projectedQualified,projectedConversion)?projectedQualified*projectedConversion/100:null;
  const projectedRevenue=both(projectedCustomers,revenuePerCustomer)?projectedCustomers*revenuePerCustomer:null;
  const incrementalRevenue=both(projectedRevenue,baselineRevenue)?projectedRevenue-baselineRevenue:null;
  const incrementalGrossProfit=both(incrementalRevenue,grossMargin)?incrementalRevenue*grossMargin/100:null;
  const taskCount=valueOrUnknown(baseline.monthlyTaskCount),minutes=valueOrUnknown(baseline.minutesPerTask),saved=valueOrUnknown(scenario.timeSavedPercent),hourly=valueOrUnknown(costs.hourlyLaborCost);
  const hoursSaved=all(taskCount,minutes,saved)?taskCount*minutes/60*saved/100:null;
  const capacityValue=both(hoursSaved,hourly)?hoursSaved*hourly:null;
  const cashSavings=valueOrUnknown(scenario.monthlyCashSavings)||0,recurring=(valueOrUnknown(costs.monthlySoftwareCost)||0)+(valueOrUnknown(costs.otherMonthlyCosts)||0);
  const netRecurringBenefit=incrementalGrossProfit==null?null:incrementalGrossProfit+cashSavings-recurring;
  const implementation=valueOrUnknown(costs.implementationCost),payback=implementation!=null&&netRecurringBenefit!=null&&netRecurringBenefit>0?implementation/netRecurringBenefit:null;
  return mapNumbers({baselineCustomers,baselineRevenue,projectedCustomers,projectedRevenue,incrementalRevenue,incrementalGrossProfit,monthlyHoursSaved:hoursSaved,monthlyCapacityValue:capacityValue,monthlyCashSavings:cashSavings,additionalRecurringCosts:recurring,netRecurringBenefit,paybackMonths:payback,labels:{baseline:'User-provided baseline',scenario:'Projected scenario'},warnings:[capacityValue!=null?'Labor capacity value is reported separately and is not counted as cash savings.':null,incrementalRevenue!=null&&grossMargin==null?'Gross margin is required before estimating profit.':null].filter(Boolean)});
}
function valueOrUnknown(value){return known(value)?Number(value):null}
function both(a,b){return a!=null&&b!=null}
function all(...values){return values.every(value=>value!=null)}
function mapNumbers(value){if(Array.isArray(value))return value.map(mapNumbers);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,mapNumbers(item)]));return typeof value==='number'?round(value):value}
