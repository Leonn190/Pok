export interface Ticket {id:string;name:string}
export class PublicQueue {
 tickets:Ticket[]=[];deadline=0;
 constructor(private lock:(tickets:Ticket[])=>void,private capacity:()=>boolean,private now:()=>number){}
 join(ticket:Ticket):'busy'|'capacity'|null {this.flush();if(!this.capacity())return'busy';if(this.tickets.some(t=>t.id===ticket.id))return null;if(this.tickets.length>=12)return'capacity';this.tickets.push(ticket);this.deadline=this.now()+7000*this.tickets.length;if(this.tickets.length===12)this.finish();return null}
 remove(id:string){const count=this.tickets.length;this.tickets=this.tickets.filter(t=>t.id!==id);if(count!==this.tickets.length)this.deadline=this.tickets.length?Math.min(this.deadline,this.now()+7000*this.tickets.length):0}
 flush(){if(this.tickets.length&&this.now()>=this.deadline)this.finish()}
 private finish(){if(!this.tickets.length||!this.capacity())return;const tickets=this.tickets.splice(0);this.deadline=0;this.lock(tickets)}
}
