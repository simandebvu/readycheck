import test from 'node:test';
import assert from 'node:assert/strict';
import {draftChecksFromTicket} from '../src/review/ticket-draft.mjs';
import {mapRequirementsToChecks,suggestedMissingChecks} from '../src/review/requirement-coverage.mjs';

const join='From "Invitation", click "Join", then see "Welcome aboard".';
const guest='From "Guest form", click "Add guest", then see "Guest added".';
const review=[
 ['The page must be free of "Patient address".','See "Patient address".',/prohibited content/],
 ['Every signed-in member sees "Roster".','See "Roster".',/access across/],
 ['When I press "Join", the page says "Welcome aboard" and my account is added to the group.',join,/membership list/],
 ['The checkout says delivery is free and shows the dispatch date.','See "Delivery is free".',/additional checkout detail/],
 ['The number of guests must increase by one.',guest,/count before and after/],
 ['Each authenticated user sees "Stats".','See "Stats".',/access across/],
 ['The page says "Done" and the user is removed from the team.','See "Done".',/membership list/],
 ['The page says "Done" and a file is created.','See "Done".',/extra requirement/],
 ['The warehouse delivers the parcel.','See "Parcel".',/destination/],
];
for(const [ticket,check,reason] of review)test('Manual evidence for '+ticket,()=>{
 const {coverage,direct,guided}=suggestedMissingChecks(ticket,[check]);
 assert.deepEqual(coverage.items.map(i=>i.status),['needs_person']);
 assert.match(coverage.items[0].reason,reason);
 assert.deepEqual([...direct,...guided],[]);
 assert.deepEqual(draftChecksFromTicket(ticket).criteria,[ticket]);
});
test('Separate guest count gets its own explanation',()=>{
 const result=mapRequirementsToChecks('Clicking "Add guest" shows "Guest added". The number of guests must increase by one.',[guest]);
 assert.deepEqual(result.items.map(i=>i.status),['matched','needs_person']);
 assert.match(result.items[1].reason,/count before and after/);
});
for(const [ticket,check] of [
 ['The checkout says delivery is free.','See "Delivery is free".'],
 ['The checkout displays standard delivery is free.','See "Standard delivery is free".'],
 ['The page displays "Patient address".','See "Patient address".'],
 ['The page shows "Roster".','See "Roster".'],
 ['When I press "Join", the page says "Welcome aboard".',join],
 ['The page says "Free of charge".','See "Free of charge".'],
 ['The page shows "Membership".','See "Membership".'],
])test('Preserve visible copy for '+ticket,()=>{
 assert.equal(mapRequirementsToChecks(ticket,[check]).matchedCount,1);
});
test('A fragment cannot establish the advertised delivery price',()=>{
 assert.equal(mapRequirementsToChecks('The checkout says delivery is free.',['See "Delivery".']).matchedCount,0);
});
