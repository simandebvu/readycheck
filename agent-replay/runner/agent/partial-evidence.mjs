// Only runner-created errors may carry execution evidence across the worker boundary.
export class PartialExecutionError extends Error {
 constructor(error, trace={}) {
  super(String(error?.message ?? error).slice(0,1500), {cause:error});
  this.name='PartialExecutionError';
  const source=error instanceof PartialExecutionError?error.partial:trace;
  this.partial={verdict:'INCONCLUSIVE',reason:this.message,evidence:['Execution stopped: '+this.message],integrity:false,
   provenance:source.provenance,stopCode:source.stopCode,...(source.truncation?{truncation:structuredClone(source.truncation)}:{}),
   observations:structuredClone(source.observations??[]),history:structuredClone(source.history??[]),
   decisions:structuredClone(source.decisions??[]),actionAttempts:structuredClone(source.actionAttempts??[])};
  // Leave room for the job envelope within the gateway's 64 KiB limit.
  const size=()=>Buffer.byteLength(JSON.stringify(this.partial));
  if(size()>48000){
   this.partial.truncation={originalBytes:size(),omittedObservations:0,omittedDecisions:0,omittedActions:0};
   while(size()>48000&&this.partial.decisions.length){this.partial.decisions.shift();this.partial.truncation.omittedDecisions++;}
   while(size()>48000&&this.partial.observations.length){this.partial.observations.shift();this.partial.truncation.omittedObservations++;}
   while(size()>48000&&(this.partial.actionAttempts.length||this.partial.history.length)){
    if(this.partial.actionAttempts.length)this.partial.actionAttempts.shift();else this.partial.history.shift();this.partial.truncation.omittedActions++;
   }
  }
 }
}
