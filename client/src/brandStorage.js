export function migrateBrandStorage(){
  for(const [legacy,current] of [['pitchpilot-theme','kestrel-theme'],['pitchpilot-report-view','kestrel-report-view'],['pitchpilot-deck-basket','kestrel-deck-basket']]){
    if(localStorage.getItem(current)===null&&localStorage.getItem(legacy)!==null)localStorage.setItem(current,localStorage.getItem(legacy));
    localStorage.removeItem(legacy);
  }
}
