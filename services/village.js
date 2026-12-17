export function verifyMovement(pass,direction,now=Date.now()){
 if(!['in','out'].includes(direction))return{ok:false,message:'Choose scan in or scan out.'};
 if(!pass)return{ok:false,message:'Pass not found. Confirm with the host.'};
 if(direction==='out')return pass.status==='Inside'?{ok:true,message:'Entry is on record. Confirm identity before recording departure.'}:{ok:false,message:'No active entry for this pass. Use the supervised household procedure.'};
 if(pass.status!=='Active')return{ok:false,message:pass.status==='Inside'?'Already scanned in. Switch to Scan OUT for departure.':'This pass is '+pass.status.toLowerCase()+'. Request a new invitation.'};
 if(!Number.isFinite(Date.parse(pass.expiresAt))||Date.parse(pass.expiresAt)<=now)return{ok:false,message:'Entry pass expired. Request a new invitation.'};
 return{ok:true,message:'Valid for entry. Check the person and vehicle before confirming.'};
}
export function villageSeed(){return{panicAlerts:[],residentInside:false,neighbourHelp:[
 {id:'help-1',ownerId:'demo-thandi',name:'Nyeleti Baloyi',area:'Extension 44',category:'Car boost',title:'Anyone with jumper cables?',body:'My car won’t start and I need a battery boost. I’m at home and can meet you outside. Thank you, neighbours!',status:'Open',offers:[]},
 {id:'help-2',ownerId:'demo-sipho',name:'Tiyani Chauke',area:'Near the village entrance',category:'Tools',title:'A ladder for an hour?',body:'Need to change a light under the patio. Happy to collect and bring it straight back.',status:'Open',offers:[]},
 {id:'help-3',ownerId:'demo-me',name:'Makhi',area:'Extension 44',category:'Errands',title:'A lift for a grocery collection',body:'Is anyone going to the shops this afternoon? I have a small grocery order to collect.',status:'Open',offers:[]}
 ],places:[
 {id:'place-1',name:'The Morning Movement',category:'Fitness',emoji:'🏋🏾',tone:'place-lime',description:'A friendly outdoor fitness group. Start small, move together, build a routine.',schedule:'Example · Mon, Wed & Fri · 06:00',area:'Community park · illustrative location',saved:false},
 {id:'place-2',name:'Village Football Club',category:'Sport',emoji:'⚽',tone:'place-purple',description:'Weekend football, skills sessions and a place for the next generation to shine.',schedule:'Example · Saturdays · 09:00',area:'Local sports field · illustrative location',saved:false},
 {id:'place-3',name:'Little Stars Crèche',category:'Childcare',emoji:'🧸',tone:'place-peach',description:'A sample early learning listing, with space for verified registration and parent enquiries.',schedule:'Example · Weekdays · 06:30–17:30',area:'Star Village · illustrative listing',saved:false},
 {id:'place-4',name:'Saturday Walking Crew',category:'Community',emoji:'👟',tone:'place-pink',description:'Fresh air, familiar faces and a gentle walk around the neighbourhood.',schedule:'Example · Saturdays · 07:00',area:'Meet at the park · illustrative location',saved:false}
 ]}}
