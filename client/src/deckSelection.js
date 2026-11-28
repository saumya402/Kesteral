export const entityId=value=>String(value?._id??value?.id??value??'');

export const ideaReportId=idea=>entityId(idea?.report);

export function selectReport(current,reportId,ideas){
  const next=entityId(reportId);
  if(!next)return{...current,reportId:''};
  const selected=ideas.find(idea=>entityId(idea)===entityId(current.ideaId));
  return{...current,reportId:next,ideaId:selected&&ideaReportId(selected)!==next?'':current.ideaId};
}

export function selectIdea(current,ideaId,ideas){
  const next=entityId(ideaId);
  if(!next)return{...current,ideaId:''};
  const selected=ideas.find(idea=>entityId(idea)===next);
  return{...current,ideaId:next,reportId:ideaReportId(selected)||current.reportId};
}

export function ideasForReport(ideas,reportId){
  const report=entityId(reportId);
  return report?ideas.filter(idea=>ideaReportId(idea)===report):ideas;
}

export function selectionFromSearch(search){
  const params=search instanceof URLSearchParams?search:new URLSearchParams(search);
  return{reportId:params.get('report')||'',ideaId:params.get('idea')||''};
}

export function selectionSearch(search,selection){
  const params=new URLSearchParams(search);
  for(const [query,key] of [['report','reportId'],['idea','ideaId']]){
    if(selection[key])params.set(query,entityId(selection[key]));else params.delete(query);
  }
  return params;
}
