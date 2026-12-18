/* In All Twelve songbook: changes-only charts written by us (no melodies, no lyrics).
   Each chart uses the same chord text as an iReal Pro chart, so ireal.js reads it and the
   band plays it, and every tune can be opened in iReal Pro too.
   Chord text: ^7 maj7, -7 m7, h7 m7b5, o7 dim7, 6, -6, 7b9, 7#9, 7#5, sus, /bass.
   Sections: *A *B *C *V *i. Bars: | between bars, two chords in a bar share it, Z ends.
   checked: '' until a person has played it through and signed it off.
   Plan: docs/SONG-LIBRARY-PLAN.md. */
(function(root){
'use strict';
const R=(ch,n)=>Array(n).fill(ch).join(' |')+' |';            // the same chord for n bars
const S=(mark,bars,time)=>`*${mark}[${time?'T'+time:''}${bars.join(' |')} ]`;  // a section
const T=(...secs)=>secs.join('').replace(/ \]$/,' Z');         // a whole chart

// Cycles through all twelve keys, by fourths
const CYC=['C','F','Bb','Eb','Ab','Db','Gb','B','E','A','D','G'];
const II={C:'D',F:'G',Bb:'C',Eb:'F',Ab:'Bb',Db:'Eb',Gb:'Ab',B:'C#',E:'F#',A:'B',D:'E',G:'A'};
const V={C:'G',F:'C',Bb:'F',Eb:'Bb',Ab:'Eb',Db:'Ab',Gb:'Db',B:'F#',E:'B',A:'E',D:'A',G:'D'};
const MI={Gb:'F#'};   // minor keys read better with sharps here
const majCycle=CYC.map(k=>`${II[k]}-7 ${V[k]}7 |${k}^7`).join(' |');
const minCycle=CYC.map(k=>{const t=MI[k]||k;const ii=t==='F#'?'G#':II[k];const v=t==='F#'?'C#':V[k];return `${ii}h7 ${v}7b9 |${t}-6`;}).join(' |');

const SONGBOOK=[
/* ---------- practice forms ---------- */
{title:'12-Bar Blues',composer:'Practice form',style:'Medium Shuffle',key:'A',bpm:96,form:'Blues',level:1,year:0,tags:['blues','practice'],
 chart:T(S('A',['A7','D7','A7','A7','D7','D7','A7','A7','E7','D7','A7','E7'],'44'))},
{title:'Jazz Blues',composer:'Practice form',style:'Medium Swing',key:'F',bpm:130,form:'Blues',level:2,year:0,tags:['blues','practice','ii-V'],
 chart:T(S('A',['F7','Bb7','F7','C-7 F7','Bb7','Bo7','F7','A-7 D7','G-7','C7','F7 D7','G-7 C7'],'44'))},
{title:'Minor Blues',composer:'Practice form',style:'Medium Swing',key:'C-',bpm:120,form:'Minor blues',level:2,year:0,tags:['blues','minor','practice'],
 chart:T(S('A',['C-7','F-7','C-7','C-7','F-7','F-7','C-7','C-7','Ab7','G7b9','C-7','Dh7 G7b9'],'44'))},
{title:'Rhythm Changes',composer:'Practice form',style:'Up Tempo Swing',key:'Bb',bpm:200,form:'Rhythm changes',level:3,year:0,tags:['rhythm changes','practice','ii-V'],
 chart:T(S('A',['Bb6 G-7','C-7 F7','D-7 G7','C-7 F7','F-7 Bb7','Eb7 Ab7','D-7 G7','C-7 F7'],'44'),
   S('A',['Bb6 G-7','C-7 F7','D-7 G7','C-7 F7','F-7 Bb7','Eb7 Ab7','C-7 F7','Bb6']),
   S('B',['D7','D7','G7','G7','C7','C7','F7','F7']),
   S('A',['Bb6 G-7','C-7 F7','D-7 G7','C-7 F7','F-7 Bb7','Eb7 Ab7','C-7 F7','Bb6']))},
{title:'Major ii-V-I in All Twelve Keys',composer:'Practice form',style:'Medium Swing',key:'C',bpm:120,form:'Cycle',level:2,year:0,tags:['ii-V','practice','all keys'],
 chart:`*A[T44${majCycle} Z`},
{title:'Minor ii-V-i in All Twelve Keys',composer:'Practice form',style:'Medium Swing',key:'C-',bpm:110,form:'Cycle',level:3,year:0,tags:['ii-V','minor','practice','all keys'],
 chart:`*A[T44${minCycle} Z`},
{title:'Turnarounds (I-vi-ii-V)',composer:'Practice form',style:'Medium Swing',key:'C',bpm:120,form:'Vamp',level:1,year:0,tags:['turnaround','ii-V','practice'],
 chart:T(S('A',['C^7 A-7','D-7 G7','E-7 A7','D-7 G7','C^7 A-7','D-7 G7','E-7 A7','D-7 G7'],'44'))},
{title:'Dorian Vamp (D-7 to G7)',composer:'Practice form',style:'Funk',key:'D-',bpm:96,form:'Vamp',level:1,year:0,tags:['modal','vamp','practice'],
 chart:T(S('A',['D-7','D-7','G7','G7','D-7','D-7','G7','G7'],'44'))},

/* ---------- jazz standards ---------- */
{title:'Autumn Leaves',composer:'Joseph Kosma',style:'Medium Swing',key:'G-',bpm:140,form:'AABC',level:1,year:1945,tags:['standard','ii-V','minor'],
 chart:T(S('A',['C-7','F7','Bb^7','Eb^7','Ah7','D7b9','G-6','G-6'],'44'),S('A',['C-7','F7','Bb^7','Eb^7','Ah7','D7b9','G-6','G-6']),
   S('B',['Ah7','D7b9','G-6','G-6','C-7','F7','Bb^7','Eb^7']),S('C',['Ah7','D7b9','G-7 C7','F-7 Bb7','Eb^7','Ah7 D7b9','G-6','G-6']))},
{title:'All the Things You Are',composer:'Jerome Kern',style:'Medium Swing',key:'Ab',bpm:150,form:'AABA',level:3,year:1939,tags:['standard','ii-V','key changes'],
 chart:T(S('A',['F-7','Bb-7','Eb7','Ab^7','Db^7','D-7 G7','C^7','C^7'],'44'),S('A',['C-7','F-7','Bb7','Eb^7','Ab^7','A-7 D7','G^7','G^7']),
   S('B',['A-7','D7','G^7','G^7','F#-7','B7','E^7','C7#5']),S('A',['F-7','Bb-7','Eb7','Ab^7','Db^7','Db-7','C-7','Bo7','Bb-7','Eb7','Ab^7','Gh7 C7b9']))},
{title:'Summertime',composer:'George Gershwin',style:'Medium Swing',key:'A-',bpm:100,form:'16-bar',level:1,year:1935,tags:['standard','minor'],
 chart:T(S('A',['A-6','Bh7 E7','A-6','A-6','D-7','D-7','Bh7','E7','A-6','Bh7 E7','A-6','D7','C^7 Bh7','A-7 D7','Bh7 E7','A-6'],'44'))},
{title:'Blue Bossa',composer:'Kenny Dorham',style:'Bossa Nova',key:'C-',bpm:140,form:'16-bar',level:1,year:1963,tags:['standard','bossa','minor','ii-V','key changes'],
 chart:T(S('A',['C-7','C-7','F-7','F-7','Dh7','G7b9','C-7','C-7'],'44'),S('B',['Eb-7','Ab7','Db^7','Db^7','Dh7','G7b9','C-7','Dh7 G7b9']))},
{title:'Take the "A" Train',composer:'Billy Strayhorn',style:'Medium Up Swing',key:'C',bpm:170,form:'AABA',level:2,year:1939,tags:['standard'],
 chart:T(S('A',['C6','C6','D7b5','D7b5','D-7','G7','C6','D-7 G7'],'44'),S('A',['C6','C6','D7b5','D7b5','D-7','G7','C6','C6']),
   S('B',['F^7','F^7','F^7','F^7','D7','D7','D-7','G7']),S('A',['C6','C6','D7b5','D7b5','D-7','G7','C6','D-7 G7']))},
{title:'Satin Doll',composer:'Duke Ellington',style:'Medium Swing',key:'C',bpm:120,form:'AABA',level:2,year:1953,tags:['standard','ii-V'],
 chart:T(S('A',['D-7 G7','D-7 G7','E-7 A7','E-7 A7','A-7 D7','Ab-7 Db7','C^7','C^7'],'44'),S('A',['D-7 G7','D-7 G7','E-7 A7','E-7 A7','A-7 D7','Ab-7 Db7','C^7','C^7']),
   S('B',['G-7 C7','G-7 C7','F^7','F^7','A-7 D7','A-7 D7','D-7','G7']),S('A',['D-7 G7','D-7 G7','E-7 A7','E-7 A7','A-7 D7','Ab-7 Db7','C^7','C^7']))},
{title:'There Will Never Be Another You',composer:'Harry Warren',style:'Medium Swing',key:'Eb',bpm:160,form:'ABAC',level:2,year:1942,tags:['standard','ii-V'],
 chart:T(S('A',['Eb^7','Eb^7','Dh7','G7b9','C-7','C-7','Bb-7','Eb7','Ab^7','Db7','Eb^7','C-7','F7','F7','F-7','Bb7'],'44'),
   S('B',['Eb^7','Eb^7','Dh7','G7b9','C-7','C-7','Bb-7','Eb7','Ab^7','Db7','Eb^7','G-7 C7','F-7','Bb7','Eb6','F-7 Bb7']))},
{title:'Fly Me to the Moon',composer:'Bart Howard',style:'Medium Swing',key:'C',bpm:120,form:'ABAB',level:1,year:1954,tags:['standard','ii-V','circle of fifths'],
 chart:T(S('A',['A-7','D-7','G7','C^7','F^7','Bh7','E7b9','A-7 A7','D-7','G7','C^7','A-7','D-7','G7','C^7','Bh7 E7b9'],'44'),
   S('B',['A-7','D-7','G7','C^7','F^7','Bh7','E7b9','A-7 A7','D-7','G7','E-7 A7','D-7','G7','C6','Bh7','E7b9']))},
{title:'Misty',composer:'Erroll Garner',style:'Ballad',key:'Eb',bpm:66,form:'AABA',level:2,year:1954,tags:['standard','ballad','ii-V'],
 chart:T(S('A',['Eb^7','Bb-7 Eb7','Ab^7','Ab-7 Db7','Eb^7 C-7','F-7 Bb7','G-7 C7','F-7 Bb7'],'44'),S('A',['Eb^7','Bb-7 Eb7','Ab^7','Ab-7 Db7','Eb^7 C-7','F-7 Bb7','Eb6','Eb6']),
   S('B',['Bb-7','Eb7','Ab^7','Ab^7','A-7','D7','G-7 C7','F-7 Bb7']),S('A',['Eb^7','Bb-7 Eb7','Ab^7','Ab-7 Db7','Eb^7 C-7','F-7 Bb7','Eb6','Eb6']))},
{title:'Body and Soul',composer:'Johnny Green',style:'Ballad',key:'Db',bpm:60,form:'AABA',level:3,year:1930,tags:['standard','ballad','public domain','key changes'],
 chart:T(S('A',['Eb-7','Bb7','Eb-7 Ab7','Db^7 Gb7','F-7 Bb7','Eb-7 D7','Db^7 Bb-7','Eb-7 Ab7'],'44'),S('A',['Eb-7','Bb7','Eb-7 Ab7','Db^7 Gb7','F-7 Bb7','Eb-7 D7','Db6','Db6']),
   S('B',['D^7 E-7','F#-7 Fo7','E-7 A7','D^7','D-7 G7','C^7','C-7 F7','Bh7 Bb7']),S('A',['Eb-7','Bb7','Eb-7 Ab7','Db^7 Gb7','F-7 Bb7','Eb-7 D7','Db6','Db6']))},
{title:'Stella by Starlight',composer:'Victor Young',style:'Medium Swing',key:'Bb',bpm:130,form:'Through-composed',level:3,year:1944,tags:['standard','ii-V','key changes'],
 chart:T(S('A',['Eh7','A7b9','C-7','F7','F-7','Bb7','Eb^7','Ab7','Bb^7','Eh7 A7b9','D-7','Bb-7 Eb7','F^7','Eh7 A7b9','Ah7','D7b9'],'44'),
   S('B',['G7#5','G7#5','C-7','C-7','Ab7','Ab7','Bb^7','Bb^7','Eh7','A7b9','Dh7','G7b9','Ch7','F7b9','Bb^7','Bb^7']))},
{title:'My Funny Valentine',composer:'Richard Rodgers',style:'Ballad',key:'C-',bpm:60,form:'ABAC',level:3,year:1937,tags:['standard','ballad','minor'],
 chart:T(S('A',['C-','C-^7','C-7','C-6','Ab^7','F-7','Dh7','G7'],'44'),S('A',['C-','C-^7','C-7','C-6','Ab^7','F-7','F-7','Bb7']),
   S('B',['Eb^7 F-7','G-7 F-7','Eb^7 F-7','G-7 F-7','Eb^7 G7','C-7 Bb7','Ab^7','Dh7 G7']),
   S('C',['C-','C-^7','C-7','C-6','Ab^7','Dh7','F-7','Bb7','Eb^7','Ab^7','Dh7 G7','C-']))},
{title:'In a Sentimental Mood',composer:'Duke Ellington',style:'Ballad',key:'F',bpm:60,form:'AABA',level:3,year:1935,tags:['standard','ballad','minor','key changes'],
 chart:T(S('A',['D- D-^7','D-7 D-6','G-7 C7','F^7','Eh7 A7b9','D- G7','G-7 C7','F^7'],'44'),S('A',['D- D-^7','D-7 D-6','G-7 C7','F^7','Eh7 A7b9','D- G7','G-7 C7','F^7 Ab7']),
   S('B',['Db^7 Bb-7','Eb-7 Ab7','Db^7 Bb-7','Eb-7 Ab7','Db^7 Bb-7','G-7 C7','F^7','Eh7 A7b9']),S('A',['D- D-^7','D-7 D-6','G-7 C7','F^7','Eh7 A7b9','D- G7','G-7 C7','F^7']))},
{title:'On Green Dolphin Street',composer:'Bronisław Kaper',style:'Medium Swing',key:'Eb',bpm:140,form:'ABAC',level:3,year:1947,tags:['standard','pedal','key changes'],
 chart:T(S('A',['Eb^7','Eb^7','Eb-7','Eb-7','F7/Eb','E^7/Eb','Eb^7','Eb^7'],'44'),S('B',['F-7','Bb7','Eb^7','Eb^7','A-7','D7','G^7','F-7 Bb7']),
   S('A',['Eb^7','Eb^7','Eb-7','Eb-7','F7/Eb','E^7/Eb','Eb^7','Eb^7']),S('C',['F-7','Bb7','Eb^7','C-7','F-7','Bb7','Eb6','F-7 Bb7']))},
{title:'Footprints',composer:'Wayne Shorter',style:'Jazz Waltz',key:'C-',bpm:160,form:'Minor blues',level:2,year:1966,tags:['modal','minor','blues','waltz'],
 chart:T(S('A',[...Array(8).fill('C-7'),...Array(4).fill('F-7'),...Array(4).fill('C-7'),'F#h7','F7','E7#9','A7#9','D7#9','Db7','C-7','C-7'],'34'))},
{title:'So What',composer:'Miles Davis',style:'Medium Up Swing',key:'D-',bpm:140,form:'AABA',level:1,year:1959,tags:['modal','minor'],
 chart:`*A[T44${R('D-7',8)}]*A[${R('D-7',8)}]*B[${R('Eb-7',8)}]*A[${R('D-7',7)}D-7 Z`},
{title:'Solar',composer:'Miles Davis',style:'Medium Swing',key:'C-',bpm:150,form:'12-bar',level:3,year:1954,tags:['ii-V','minor','key changes'],
 chart:T(S('A',['C-^7','C-^7','G-7','C7','F^7','F^7','F-7','Bb7','Eb^7','Eb-7 Ab7','Db^7','Dh7 G7'],'44'))},
{title:'Blue Monk',composer:'Thelonious Monk',style:'Medium Swing',key:'Bb',bpm:120,form:'Blues',level:1,year:1954,tags:['blues'],
 chart:T(S('A',['Bb7 Eb7','Bb7','Bb7','Bb7','Eb7','Eo7','Bb7','G7','C-7','F7','Bb7 G7','C-7 F7'],'44'))},
{title:'Mr. P.C.',composer:'John Coltrane',style:'Up Tempo Swing',key:'C-',bpm:220,form:'Minor blues',level:2,year:1959,tags:['blues','minor'],
 chart:T(S('A',['C-7','C-7','C-7','C-7','F-7','F-7','C-7','C-7','Ab7','G7','C-7','G7'],'44'))},
{title:'The Girl from Ipanema',composer:'Antonio Carlos Jobim',style:'Bossa Nova',key:'F',bpm:130,form:'AABA',level:2,year:1962,tags:['standard','bossa','key changes'],
 chart:T(S('A',['F^7','F^7','G7','G7','G-7','Gb7','F^7','Gb7'],'44'),S('A',['F^7','F^7','G7','G7','G-7','Gb7','F^7','F^7']),
   S('B',['Gb^7','Gb^7','B7','B7','F#-7','F#-7','D7','D7','G-7','G-7','Eb7','Eb7','A-7','D7b9','G-7','C7']),
   S('A',['F^7','F^7','G7','G7','G-7','Gb7','F^7','F^7']))},
{title:'Corcovado (Quiet Nights)',composer:'Antonio Carlos Jobim',style:'Bossa Nova',key:'C',bpm:120,form:'AB',level:2,year:1960,tags:['standard','bossa'],
 chart:T(S('A',['A-6','Abo7','G-7','C7','F^7','F-6','E-7','A7','D7','D7','D-7','G7','E-7','A7','D-7','G7'],'44'),
   S('B',['A-6','Abo7','G-7','C7b9','F^7','F-6','E-7','A7b9','D-7','F-6','E-7','A7','D-7','G7','C6','D-7 G7']))},
{title:'Days of Wine and Roses',composer:'Henry Mancini',style:'Medium Swing',key:'F',bpm:130,form:'AB',level:2,year:1962,tags:['standard','ii-V'],
 chart:T(S('A',['F^7','Eb7','A-7','D7b9','G-7','G-7','Bb-7','Eb7','A-7','D7b9','G-7','C7','A-7','D7b9','G-7','C7'],'44'),
   S('B',['F^7','Eb7','A-7','D7b9','G-7','G-7','Bb-7','Eb7','A-7','D-7','Bh7','E7b9','A-7 D7','G-7 C7','F6','G-7 C7']))},
{title:'Just Friends',composer:'John Klenner',style:'Medium Swing',key:'G',bpm:160,form:'AB',level:2,year:1931,tags:['standard','ii-V','public domain 2027'],
 chart:T(S('A',['C^7','C^7','C-7','F7','G^7','G^7','Bb-7','Eb7','A-7','D7','B-7','E7','A-7','D7','B-7 E7','A-7 D7'],'44'),
   S('B',['C^7','C^7','C-7','F7','G^7','G^7','Bb-7','Eb7','A-7','D7','B-7','E7','A-7','D7','G6','A-7 D7']))},
{title:'All of Me',composer:'Gerald Marks and Seymour Simons',style:'Medium Swing',key:'C',bpm:140,form:'AB',level:1,year:1931,tags:['standard','public domain 2027'],
 chart:T(S('A',['C6','C6','E7','E7','A7','A7','D-7','D-7','E7','E7','A-7','A-7','D7','D7','D-7','G7'],'44'),
   S('B',['C6','C6','E7','E7','A7','A7','D-7','D-7','F6','F-6','E-7','A7','D-7','G7','C6','D-7 G7']))},
{title:'Georgia on My Mind',composer:'Hoagy Carmichael',style:'Ballad',key:'F',bpm:66,form:'AABA',level:2,year:1930,tags:['standard','ballad','public domain'],
 chart:T(S('A',['F^7','A7','D-7','D-7/C','Bb^7','Bo7','F^7 D-7','G-7 C7'],'44'),S('A',['F^7','A7','D-7','D-7/C','Bb^7','Bo7','F6 Bb7','F6']),
   S('B',['D- G-7','D- Bb7','D- G-7','D- G7','D- G-7','D- Bb7','A-7 D7','G-7 C7']),S('A',['F^7','A7','D-7','D-7/C','Bb^7','Bo7','F6 Bb7','F6']))},
{title:'Sweet Georgia Brown',composer:'Ben Bernie, Maceo Pinkard and Kenneth Casey',style:'Up Tempo Swing',key:'F',bpm:200,form:'ABAC',level:2,year:1925,tags:['standard','public domain','dominant chains'],
 chart:T(S('A',['D7','D7','G7','G7','C7','C7','F6','F6'],'44'),S('B',['D7','D7','G7','G7','A-','E7','A-','C7']),
   S('A',['D7','D7','G7','G7','C7','C7','F6','F6']),S('C',['D-','A7','D-','A7','F6','D7','G-7 C7','F6']))},
{title:'Honeysuckle Rose',composer:'Fats Waller',style:'Medium Swing',key:'F',bpm:150,form:'AABA',level:2,year:1929,tags:['standard','public domain','ii-V'],
 chart:T(S('A',['G-7 C7','G-7 C7','G-7 C7','G-7 C7','F6','D7','G-7 C7','F6'],'44'),S('A',['G-7 C7','G-7 C7','G-7 C7','G-7 C7','F6','D7','G-7 C7','F6']),
   S('B',['F7','F7','Bb6','Bb6','G7','G7','G-7','C7']),S('A',['G-7 C7','G-7 C7','G-7 C7','G-7 C7','F6','D7','G-7 C7','F6']))},
{title:'Bye Bye Blackbird',composer:'Ray Henderson',style:'Medium Swing',key:'F',bpm:130,form:'ABCD',level:2,year:1926,tags:['standard','public domain'],
 chart:T(S('A',['F6','F6','G-7 C7','F6','F6','F7','Bb^7','Bb-6'],'44'),S('B',['F6','D7','G-7','C7','G-7','C7','F6','F6']),
   S('C',['Eh7','A7b9','D-','D-7/C','Bh7','E7','G-7','C7']),S('D',['F6','D7','G-7','C7','G-7 C7','F6','G-7 C7','F6']))},
{title:'Cantaloupe Island',composer:'Herbie Hancock',style:'Funk',key:'F-',bpm:110,form:'16-bar',level:1,year:1964,tags:['modal','minor','funk'],
 chart:T(S('A',[...Array(4).fill('F-7'),...Array(4).fill('Db7'),...Array(4).fill('D-7'),...Array(4).fill('F-7')],'44'))},
{title:'Watermelon Man',composer:'Herbie Hancock',style:'Funk',key:'F',bpm:120,form:'16-bar blues',level:1,year:1962,tags:['blues','funk'],
 chart:T(S('A',['F7','F7','F7','F7','Bb7','Bb7','F7','F7','C7','Bb7','C7','Bb7','C7','Bb7','F7','F7'],'44'))},

/* ---------- pop, rock, soul and blues ---------- */
{title:'Let It Be',composer:'John Lennon and Paul McCartney',style:'Even 8ths',key:'C',bpm:72,form:'Verse-chorus',level:1,year:1970,tags:['pop','beatles'],
 chart:T(S('A',['C G','A- F','C G','F C','C G','A- F','C G','F C'],'44'),S('B',['A- G','F C','C G','F C']))},
{title:'Yesterday',composer:'John Lennon and Paul McCartney',style:'Even 8ths',key:'F',bpm:96,form:'AABA',level:2,year:1965,tags:['pop','beatles'],
 chart:T(S('A',['F','E-7 A7','D- D-/C','Bb C7','F C/E','D- G7','Bb F'],'44'),S('A',['F','E-7 A7','D- D-/C','Bb C7','F C/E','D- G7','Bb F']),
   S('B',['E-7 A7','D- C','Bb G-','C7 F','E-7 A7','D- C','Bb G-','C7 F']),S('A',['F','E-7 A7','D- D-/C','Bb C7','F C/E','D- G7','Bb F']))},
{title:"Isn't She Lovely",composer:'Stevie Wonder',style:'Shuffle',key:'C#-',bpm:118,form:'Vamp',level:1,year:1976,tags:['soul','vamp','stevie wonder'],
 chart:T(S('A',['C#-7','F#7','B^7','G#7','C#-7','F#7','B^7','G#7'],'44'))},
{title:'Sir Duke',composer:'Stevie Wonder',style:'Funk',key:'B',bpm:106,form:'Verse-chorus',level:2,year:1976,tags:['soul','funk','stevie wonder'],
 chart:T(S('A',['B6','G#-7','E^7','F#7','B6','G#-7','E^7','F#7'],'44'),S('B',['C#-7 D#-7','E^7 F#7','C#-7 D#-7','E^7 F#7']))},
{title:'Wish You Were Here',composer:'Roger Waters and David Gilmour',style:'Even 8ths',key:'G',bpm:62,form:'Verse',level:1,year:1975,tags:['rock','pink floyd'],
 chart:T(S('i',['E-7 G','E-7 G','E-7 A7sus','E-7 A7sus','G'],'44'),S('A',['C','D/F#','A-','G','D/F#','C','A-','G']))},
{title:"Ain't No Sunshine",composer:'Bill Withers',style:'Even 8ths',key:'A-',bpm:78,form:'Verse',level:1,year:1971,tags:['soul','minor'],
 chart:T(S('A',['A-','A- E-7 G','A-','A- E-7 G','E-7','D-7','A-','A- E-7 G'],'44'))},
{title:'Stand by Me',composer:'Ben E. King, Jerry Leiber and Mike Stoller',style:'Even 8ths',key:'A',bpm:118,form:'Vamp',level:1,year:1961,tags:['soul','pop','vamp'],
 chart:T(S('A',['A','A','F#-','F#-','D','E','A','A'],'44'))},
{title:'Sunny',composer:'Bobby Hebb',style:'Funk',key:'A-',bpm:120,form:'Vamp',level:1,year:1966,tags:['soul','minor','ii-V'],
 chart:T(S('A',['A-7','C7','F^7','Bh7 E7','A-7','C7','F^7','Bh7 E7'],'44'))},
{title:'The Thrill Is Gone',composer:'Rick Darnell and Roy Hawkins',style:'Even 8ths',key:'B-',bpm:90,form:'Minor blues',level:1,year:1951,tags:['blues','minor'],
 chart:T(S('A',['B-','B-','B-','B-','E-7','E-7','B-','B-','G^7','F#7','B-','F#7'],'44'))},
{title:'Superstition',composer:'Stevie Wonder',style:'Funk',key:'Eb-',bpm:100,form:'Verse-chorus',level:1,year:1972,tags:['funk','vamp','stevie wonder'],
 chart:T(S('A',['Eb-7','Eb-7','Eb-7','Eb-7','Eb-7','Eb-7','Eb-7','Eb-7'],'44'),S('B',['B7 Bb7','B7 Bb7','B7 Bb7','Eb-7']))},
{title:'Valerie',composer:'Dave McCabe and The Zutons',style:'Motown',key:'Eb',bpm:108,form:'Verse-chorus',level:1,year:2006,tags:['soul','pop'],
 chart:T(S('A',['Eb^7','Eb^7','F-7','F-7','Eb^7','Eb^7','F-7','F-7'],'44'),S('B',['Ab^7','G-7','Ab^7','G-7','Ab^7','G-7','F-7','Bb7']))},
{title:"Knockin' on Heaven's Door",composer:'Bob Dylan',style:'Even 8ths',key:'G',bpm:68,form:'Vamp',level:1,year:1973,tags:['rock','folk','vamp'],
 chart:T(S('A',['G','D','A-','A-','G','D','C','C'],'44'))}
];

root.SONGBOOK=SONGBOOK;
if(typeof module!=='undefined'&&module.exports)module.exports=SONGBOOK;
})(typeof window!=='undefined'?window:globalThis);
