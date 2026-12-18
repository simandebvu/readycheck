// Pinned, self-contained synthetic previews. Existing projects keep their saved URL.
export const DEMO_PREVIEWS=[
 {id:'field-supply',label:'Field Supply live preview',url:'https://readycheck-dy9dsd15k-simandebvus-projects.vercel.app/',description:'Product filters and availability'},
 {id:'juniper',label:'Juniper checkout',url:'https://readycheck-auj9lov34-simandebvus-projects.vercel.app/',description:'Shopping cart and test checkout'},
 {id:'relay',label:'Relay support desk',url:'https://readycheck-gdetf5wqz-simandebvus-projects.vercel.app/',description:'Simulated support inbox, no sign-in required'}
];

// Use the same reviewed starter in the board guide and the matching Jira ticket.
export const extendedTicket='The page shows “3 products”. Clicking “Available only” shows “2 products” and hides “Camp Mug”. Clicking “Clear filter” shows “3 products” again.';
export const fieldTicket='The page shows “3 products”. Clicking “Available only” shows “2 products”. Clicking “Clear filter” shows “3 products” again.';
export const fieldChecks=[
 'See "3 products".',
 'From "3 products", click "Available only", then see "2 products".',
 'From "2 products", click "Clear filter", then see "3 products".'
];

export const fieldShops={
 original:'https://readycheck-8qxa73mdg-simandebvus-projects.vercel.app/',
 repair:'https://readycheck-8wnusv2ir-simandebvus-projects.vercel.app/'
};
export const mugTicket=fieldTicket+' Clearing the filter also restores Camp Mug.';
export const mugChecks=[...fieldChecks,'From "2 products", click "Clear filter", then see "Camp Mug".'];

// Existing tickets may also require the mug to disappear during filtering.
export function fieldStarter(description){
 const normalize=text=>text.trim().replace(/[“”]/g,'"');
 const text=normalize(String(description??''));
 if(text===normalize(mugTicket))return mugChecks;
 if(text===normalize(fieldTicket))return fieldChecks;
 if(text===normalize(extendedTicket))return [
  ...fieldChecks.slice(0,2),
  'From "3 products", click "Available only", then no longer see "Camp Mug".',
  fieldChecks[2]
 ];
 return null;
}
