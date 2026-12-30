# PLC ladder editor: shared contract
The EV control panel simulator (geo_claude/preview.html, one page, one global scope, no modules) gets an editor for its PLC
program. The PLC is an LS XGB with 16 inputs and 16 relay outputs. Today the program is hard coded in stepScan() of
`plc/engine_reference.js` (read only copy). We turn it into data that the user can see running, change and write to the PLC.

## Rules for everyone
- Write ONLY the files you own, inside `geo_claude/plc/`. Never edit anything else: no build, deploy, 3D or UI files. Do not run Blender.
- Browser runs only through `bash ../review_opus_1223/br.sh <seconds> <script.cjs> [args]` (it queues for a shared lock; script paths are
  relative to review_opus_1223, so pass an absolute path). `review_opus_1223/lib.cjs` shows how playwright-core and Edge are started.
  Keep every single run under about 60 s. Node: `/c/Users/1ejw3/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe`.
- Each file is one IIFE that defines exactly one global (`const LadderCore=(()=>{...})()`), and ends with
  `if(typeof module!=='undefined')module.exports=LadderCore;`. No libraries, no network, no eval. Plain modern JS.
- If another part is not there yet, write a small stub in your own test file; never write into another owner's file.
- Visible text is English, plain full sentences for messages, no brand or model names, no emoji.
- Look: an engineering tool. Dark neutral page (#101114 ground, #e8eaed text, 1px hairlines), one signal colour for energised
  parts (#5fd08a), one for errors (#e26256). No gradients, glow, glass, pills or decorative icons. Address text in a monospace face.
- Finish with a short report: what works, what you tested with counts, what is missing or doubtful. Report failures honestly.

## Program model (plain JSON)
Program {version:1, name, rungs:[Rung]}
Rung    {id:'r1', comment:'', logic:Node, out:[Out,...]}        out has 1..8 entries, all driven by the result of logic
Node    {id:'n1', t:'S', c:[Node,...]}   series, 0..n children, empty = always true
        {id, t:'O', c:[Node,...]}        parallel, 2..n children
        {id, t:'NO'|'NC'|'P'|'N', a:'P00000'}   normally open, normally closed, rising edge, falling edge
Out     {id:'o1', t:'OUT'|'SET'|'RST', a} | {id, t:'TON'|'TOF', a:'T0000', pre:<units of 100 ms>} | {id, t:'CTU'|'CTR', a:'C0000', pre:<count>}
RST on a T or C address clears its value and its bit. Ids are unique in the whole program. logic is always an 'S' node at the top.
Normal form: no S directly inside S, no O directly inside O, no O with fewer than 2 children, no empty S except the top one.
Limits: 64 rungs, 12 contacts in series, 8 parallel branches, 200 nodes per rung.

Addresses: inputs P00000-P0000F (read only), outputs P00020-P0002F, memory M00000-M0000F, timers T0000-T0015, counters C0000-C0015
(decimal), F00000 always on (read only). Hexadecimal digits are upper case.

## Scan rules
Rungs run top to bottom, outputs of a rung left to right; a later rung sees the new values at once, an earlier one in the next scan.
P/N contacts keep their previous value per contact (by node id), refreshed whenever the contact is reached; all contacts of a rung
are always evaluated, with no short cut, so that edges are never missed. Before the first scan the previous value is false.
TON: bit on after the input was on for pre*100 ms, off at once when it goes off. TOF: on with the input, off pre*100 ms after it goes off.
CTU: counts rising edges of the input, bit on when value>=pre, keeps the bit until RST. CTR: ring counter; each rising edge counts up, the bit is
on while value==pre, and the next edge after that returns the value to 0 and the bit to off (pre 1 = toggle, exactly as in engine_reference.js).
Power off clears everything (P, M, T, C, edges).

## Interfaces
LadderCore (owner A, `ladder_core.js`)
  ORIGINAL                     frozen Program equal to the behaviour of engine_reference.js (use section comments as rung comments)
  clone(p)  normalize(p)  newId(p,prefix)  walk(rung,fn)  find(p,id)->{rung,rungIndex,node,parent,index}|null
  parseAddress(s)->{ok,a,kind:'input'|'output'|'memory'|'timer'|'counter'|'flag',message}   accepts p0, P00000, m1, t3, P2A and returns the full form
  validate(p)->[{level:'error'|'warning',rungId,id,message}]   structure, limits, addresses, writing to read only bits, missing pre, double OUT coil,
                               one timer or counter driven twice, contacts on bits nothing ever writes. message is a sentence.
  createState()                {bits:{},t:{},c:{},edge:{}}
  scan(p,state,inputs,dtMs)->trace     inputs {P00000:bool,...}. trace {rung:{r1:bool}, node:{n1:{in:bool,on:bool,out:bool}}, out:{o1:bool}}
                               in = power arrives at the element, on = the contact itself conducts, out = in&&on. value of T/C in state.t / state.c {v,on}
  serialize(p)->string  parse(string)->{ok,program,message}   strict: rejects unknown keys, wrong types and anything over the limits
  diff(a,b)->[{type:'added'|'removed'|'changed'|'moved',rungId,text}]
LadderView (owner B, `ladder_view.js`, `ladder_view.css`)
  create(host,{symbols,onPick,onOpen}) -> {setProgram(p),setTrace(trace,state),select(id|null),scrollTo(rungId),setIssues(list),destroy()}
  symbols: {P00000:'Start',...} shown under the address. onPick({kind:'rung'|'node'|'out'|'gap',rungId,id,index,side,event}); onOpen is a double click or Enter.
  setTrace runs up to 20 times a second and only toggles classes and changed text: no relayout.
LadderEdit (owner C, `ladder_edit.js`, `ladder_edit.css`)
  ops: pure functions program->new program (never change the argument): insertSeries, insertParallel, remove, setNode, setOut, addOut, addRung, removeRung,
       moveRung, duplicateRung, setComment. Every result is in normal form.
  open({program,original,symbols,live:()=>({trace,state,running}),onWrite(program)->{ok,message},onClose}) builds the whole editor in a <dialog id="plcEditor">
LadderLint (owner D, `ladder_lint.js`)
  effects(p)->[{level:'danger'|'note',rungId,message}]   what the change means for the real machine, compared with ORIGINAL, found by running the program
  EXAMPLES [{name,text,program}]                          four or five small, useful, tested changes of the original program

## What is wired (simulator)
Inputs: P00000 Start, P00001 D, P00002 N, P00003 R, P00004 Brake, P00005 not fitted, P00006 Lights, P00007 Turn left, P00008 Turn right, P00009 Hazard. P0000A-P0000F free.
Outputs: P00020 Power lamp, P00021 Start (SSR, controller supply), P00022 D lamp, P00023 N lamp, P00024 R lamp, P00025 Main contactor, P00026 Brake lamp,
P00027 not fitted, P00028 Lights, P00029 Turn left relay, P0002A Turn right relay. P0002B-P0002F free.
Memory: M00000 started, M00001 D, M00002 N, M00003 R, M00004 brake. Direction (FWD/REV) follows the D and R outputs through relays. The flasher is an external relay.
Changing the program means: the user edits a copy, presses Write, errors block the write, warnings are listed, then the 3D model runs the new program at once.
Original returns to ORIGINAL. The written program is kept in localStorage. The editor shows live power flow of the program that is running;
while the copy differs from it, the changed rungs are shown without power flow.
