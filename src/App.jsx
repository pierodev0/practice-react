import React, { useEffect, useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { 
  Play, Pause, Plus, FileDown, FileUp, ChevronRight, ArrowLeft, 
  MoreVertical, Copy, Trash2, Archive, ExternalLink, Menu, 
  Volume2, VolumeX, Check, GripVertical, X 
} from 'lucide-react';
import classNames from 'classnames'; // Utilidad opcional, o usar template literals
import { useAppStore } from './useStore'; // Asegúrate de que la ruta sea correcta

// --- HELPERS ---
const formatTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

const parseComment = (text, onImgClick) => {
  if (!text) return null;
  const urls = text.match(/(https?:\/\/[^\s]+)/g) || [];
  const imgs = urls.filter(u => u.match(/\.(jpeg|jpg|gif|png|webp)$/i));
  const links = urls.filter(u => !u.match(/\.(jpeg|jpg|gif|png|webp)$/i));
  
  return (
    <div className="mt-3 space-y-2">
      {links.map((l, i) => <a key={i} href={l} target="_blank" rel="noreferrer" className="link link-primary flex items-center gap-1 text-sm truncate bg-base-100 p-2 rounded-lg border border-base-300"><ExternalLink size={14}/> {l}</a>)}
      <div className="flex flex-wrap gap-2">
        {imgs.map((img, i) => <img key={i} src={img} className="w-20 h-20 object-cover rounded-lg border border-base-300 cursor-zoom-in hover:opacity-80 transition" onClick={(e) => { e.stopPropagation(); onImgClick(img); }} />)}
      </div>
    </div>
  );
};

// --- SUB-COMPONENTS ---

const ExerciseItem = ({ ex, index, activeId, isPlaying, playFn, pauseFn, viewDetailsFn }) => {
  const isActive = ex.id === activeId;
  const isRunning = isActive && isPlaying;
  const progress = ex.completed ? 100 : (isActive ? ((ex.durationSec - ex.remainingSec)/ex.durationSec)*100 : 0);

  return (
    <Draggable draggableId={String(ex.id)} index={index}>
      {(provided, snapshot) => (
        <div ref={provided.innerRef} {...provided.draggableProps}
          className={classNames(
            "card bg-base-200 shadow-sm border relative overflow-hidden transition-all mb-3 select-none",
            {
              "bg-secondary border-secondary scale-[1.02] ring-1 ring-primary/30": isActive,
              "bg-accent/10 border-accent": ex.completed,
              "border-base-300": !isActive && !ex.completed,
              "shadow-2xl scale-105 z-50": snapshot.isDragging
            }
          )}>
          {/* Progress Bar Background */}
          <div className="absolute inset-0 bg-accent/20 z-0 transition-all duration-300 ease-linear" style={{ width: `${progress}%` }}></div>

          <div className="card-body p-0 flex-row items-center z-10 relative">
            {/* Drag Handle */}
            <div {...provided.dragHandleProps} className="p-4 pr-2 text-base-content/30 cursor-grab active:cursor-grabbing hover:text-base-content/60">
              <GripVertical size={20} />
            </div>

            {/* Content Area */}
            <div className="flex-1 py-3 pr-2 flex items-center gap-3 cursor-pointer" 
                 onClick={() => isRunning ? pauseFn() : playFn(ex.id)}>
              
              <button className={classNames("btn btn-circle btn-md flex-shrink-0 transition-all border-none", {
                "btn-accent text-white": ex.completed,
                "bg-primary text-white hover:bg-primary-focus": isRunning,
                "bg-white text-primary border border-base-200 shadow-sm hover:bg-base-100": !isRunning && !ex.completed
              })}>
                {ex.completed ? <Check size={20} /> : (isRunning ? "Stop" : "Start")}
              </button>

              <div className="min-w-0 flex-1">
                <h3 className={classNames("font-medium truncate", { "text-accent-focus": ex.completed })}>{ex.title}</h3>
                <div className="flex items-center gap-2 text-xs opacity-70 mt-1">
                  <span className={classNames("font-mono", { "font-bold text-primary": isActive })}>{formatTime(isActive ? ex.remainingSec : ex.durationSec)}</span>
                  <span className="badge badge-sm badge-ghost border-base-300">{ex.bpm} BPM</span>
                  {!ex.autoStart && <VolumeX size={12} className="text-base-content/50" />}
                  {ex.reps > 1 && <span className="badge badge-sm badge-info">Rep {ex.currentRep}/{ex.reps}</span>}
                </div>
              </div>
            </div>

            {/* Details Button */}
            <button className="btn btn-ghost btn-circle text-base-content/40 hover:text-primary" 
                    onClick={(e) => { e.stopPropagation(); viewDetailsFn(ex.id); }}>
              <ChevronRight size={22} />
            </button>
          </div>
        </div>
      )}
    </Draggable>
  );
};

const HeaderControls = () => {
  const { currentRoutineId, routines, globalBpm, setBpm, isPlaying, isAudioOn, toggleGlobalPlay, toggleAudio, globalSeconds, autoplay, setSidebarOpen } = useAppStore();
  const currentRoutine = routines.find(r => r.id === currentRoutineId) || {};
  const totalTime = currentRoutine.exercises?.filter(e=>!e.archived).reduce((acc, c) => acc + (c.durationSec * c.reps), 0) || 0;

  return (
    <div className="bg-primary text-primary-content rounded-b-3xl shadow-lg z-20 relative p-4 pb-6 space-y-4 transition-all duration-300">
      {/* Top Bar */}
      <div className="navbar min-h-0 p-0">
        <div className="flex-none">
          <button className="btn btn-ghost btn-circle text-white" onClick={() => setSidebarOpen(true)}><Menu /></button>
        </div>
        <div className="flex-1 justify-center min-w-0">
          <h1 className="text-lg font-bold truncate px-2">{currentRoutine.name}</h1>
        </div>
        <div className="flex-none w-10"></div>
      </div>

      {/* Main Controls */}
      <div className="flex justify-between items-center px-4">
        <div className="flex flex-col items-center gap-1 w-1/3">
          <button className="btn btn-xs btn-ghost text-white/80 hover:bg-white/20" onClick={() => setBpm(globalBpm + 1)}>▲</button>
          <span className="font-bold text-2xl font-mono leading-none">{globalBpm}<span className="text-xs font-sans block opacity-60">BPM</span></span>
          <button className="btn btn-xs btn-ghost text-white/80 hover:bg-white/20" onClick={() => setBpm(Math.max(1, globalBpm - 1))}>▼</button>
        </div>
        
        <div className="w-1/3 flex justify-center">
          <button 
            className={classNames("btn btn-circle w-20 h-20 border-4 border-white/30 backdrop-blur-sm shadow-xl transition-transform active:scale-95", {
              "btn-active bg-white/30": isAudioOn && isPlaying,
              "bg-white/10": !isAudioOn || !isPlaying
            })}
            onClick={() => isPlaying ? toggleAudio() : toggleGlobalPlay()}
          >
            {isAudioOn && isPlaying ? <Pause size={36} fill="white" /> : <Play size={36} fill="white" className="ml-1" />}
          </button>
        </div>

        <div className="w-1/3 flex flex-col items-center justify-center opacity-70">
           <span className="text-3xl font-bold">4/4</span>
        </div>
      </div>

      {/* Footer Info */}
      <div className="flex justify-between items-end px-2 pt-2">
         <div className="text-xs font-mono bg-black/20 px-3 py-1 rounded-full">
            {formatTime(globalSeconds)} / {formatTime(totalTime)}
         </div>
         
         <div className="flex items-center gap-3">
             <div className="flex items-center gap-2 bg-black/10 px-2 py-1 rounded-lg">
                <span className="text-xs font-medium">Auto</span>
                <input type="checkbox" className="toggle toggle-xs toggle-success border-white/40" 
                       checked={useAppStore.getState().autoplay} 
                       onChange={(e) => useAppStore.setState({ autoplay: e.target.checked })} />
             </div>
             <button className="btn btn-xs btn-outline text-white border-white/40 hover:bg-white/20 hover:border-white" onClick={useAppStore.getState().resetRoutine}>RESET</button>
         </div>
      </div>
    </div>
  );
};

// --- VIEWS ---

const Dashboard = () => {
  const { routines, currentRoutineId, reorderExercises, activeExerciseId, isPlaying, playExercise, pauseRoutine, setViewingExerciseId, setView } = useAppStore();
  const currentRoutine = routines.find(r => r.id === currentRoutineId);
  
  if (!currentRoutine) return null;

  const onDragEnd = (result) => {
    if (!result.destination) return;
    reorderExercises(result.source.index, result.destination.index);
  };

  return (
    <div className="flex flex-col h-full bg-base-100">
      <HeaderControls />
      <div className="flex-1 overflow-y-auto p-4 pb-24">
        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="list">
            {(provided) => (
              <div {...provided.droppableProps} ref={provided.innerRef}>
                {currentRoutine.exercises.filter(e => !e.archived).map((ex, index) => (
                  <ExerciseItem 
                    key={ex.id} ex={ex} index={index} 
                    activeId={activeExerciseId} isPlaying={isPlaying}
                    playFn={playExercise} pauseFn={pauseRoutine} viewDetailsFn={(id) => { setViewingExerciseId(id); setView('details'); }}
                  />
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </div>
      
      {/* FAB */}
      <button className="btn btn-circle btn-primary btn-lg fixed bottom-6 right-6 shadow-xl z-30" 
              onClick={() => document.getElementById('create_modal').showModal()}>
        <Plus size={32} />
      </button>
    </div>
  );
};

const DetailView = () => {
  const { viewingExerciseId, routines, currentRoutineId, updateExercise, duplicateExercise, deleteExercise, setView, activeExerciseId, isPlaying, playExercise, pauseRoutine, setLightboxUrl } = useAppStore();
  const routine = routines.find(r => r.id === currentRoutineId);
  const ex = routine?.exercises.find(e => e.id === viewingExerciseId);
  
  if (!ex) return <div className="p-10">Exercise not found</div>;

  const isRunning = activeExerciseId === ex.id && isPlaying;
  const update = (data) => updateExercise(ex.id, data);

  // Time Handlers
  const modTime = (type, val) => {
    let total = ex.durationSec;
    if (type === 'min') total = Math.max(0, total + val * 60);
    else total = Math.max(0, total + val);
    update({ durationSec: total, remainingSec: total });
  };

  return (
    <div className="flex flex-col h-full bg-base-100 animate-fade-in-right">
      {/* Navbar */}
      <div className="navbar bg-primary text-primary-content sticky top-0 z-30 shadow-md">
        <button className="btn btn-ghost btn-circle" onClick={() => setView('dashboard')}><ArrowLeft /></button>
        <span className="flex-1 text-lg font-bold text-center">Detalles</span>
        <div className="dropdown dropdown-end">
           <label tabIndex={0} className="btn btn-ghost btn-circle"><MoreVertical /></label>
           <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-52 text-base-content mt-4">
             <li><a onClick={() => { duplicateExercise(ex); setView('dashboard'); }}><Copy size={16}/> Duplicar</a></li>
             <li><a onClick={() => { update({ archived: true }); setView('dashboard'); }}><Archive size={16}/> Archivar</a></li>
             <li><a className="text-error" onClick={() => { if(confirm("¿Eliminar?")) { deleteExercise(ex.id); setView('dashboard'); } }}><Trash2 size={16}/> Eliminar</a></li>
           </ul>
        </div>
      </div>

      <div className="p-4 space-y-4 overflow-y-auto pb-10">
        {/* Main Card */}
        <div className="card bg-base-200 shadow-sm p-6 border border-base-300">
           <input type="text" className="input input-ghost text-2xl font-bold px-0 w-full focus:bg-transparent" 
                  value={ex.title} onChange={(e) => update({ title: e.target.value })} />
           
           <div className="flex justify-between items-center my-6 opacity-80">
              <span className="text-4xl font-mono tracking-tighter">
                 {formatTime(activeExerciseId === ex.id ? (routine.exercises.find(e=>e.id===activeExerciseId).remainingSec) : ex.remainingSec)}
              </span>
              <div className="badge badge-lg badge-info p-3">Rep {ex.currentRep}/{ex.reps}</div>
           </div>

           <div className="grid grid-cols-3 gap-3">
              <button className="btn btn-outline btn-error" onClick={() => { update({ remainingSec: ex.durationSec, completed: false, currentRep: 1 }); if(isRunning) pauseRoutine(); }}>Reset</button>
              <button className={classNames("btn", isRunning ? "btn-primary" : "btn-outline btn-primary")} onClick={() => isRunning ? pauseRoutine() : playExercise(ex.id)}>
                 {isRunning ? "Pausa" : "Iniciar"}
              </button>
              <button className="btn btn-outline btn-success" onClick={() => { update({ completed: true, remainingSec: 0 }); setView('dashboard'); }}>Listo</button>
           </div>
        </div>

        {/* Settings Card */}
        <div className="card bg-base-200 shadow-sm p-4 space-y-4 border border-base-300">
           <div className="flex justify-between items-center">
              <span className="font-medium">Repeticiones</span>
              <div className="join border border-base-300 rounded-lg">
                 <button className="join-item btn btn-sm btn-ghost" onClick={() => update({ reps: Math.max(1, ex.reps - 1) })}>-</button>
                 <span className="join-item btn btn-sm btn-ghost no-animation w-12">{ex.reps}</span>
                 <button className="join-item btn btn-sm btn-ghost" onClick={() => update({ reps: ex.reps + 1 })}>+</button>
              </div>
           </div>
           
           {/* Durations */}
           {[
             { label: "Minutos", type: 'min', val: Math.floor(ex.durationSec / 60), diff: 1 },
             { label: "Segundos", type: 'sec', val: ex.durationSec % 60, diff: 5 }
           ].map((item, i) => (
             <div key={i} className="flex justify-between items-center">
                <span className="font-medium">{item.label}</span>
                <div className="join border border-base-300 rounded-lg">
                  <button className="join-item btn btn-sm btn-ghost" onClick={() => modTime(item.type, -item.diff)}>-</button>
                  <span className="join-item btn btn-sm btn-ghost no-animation w-12">{item.val}</span>
                  <button className="join-item btn btn-sm btn-ghost" onClick={() => modTime(item.type, item.diff)}>+</button>
                </div>
             </div>
           ))}

           <div className="flex justify-between items-center">
              <span className="font-medium">Tempo (BPM)</span>
              <div className="join border border-base-300 rounded-lg">
                 <button className="join-item btn btn-sm btn-ghost" onClick={() => update({ bpm: Math.max(1, ex.bpm - 5) })}>-</button>
                 <span className="join-item btn btn-sm btn-ghost no-animation w-12">{ex.bpm}</span>
                 <button className="join-item btn btn-sm btn-ghost" onClick={() => update({ bpm: ex.bpm + 5 })}>+</button>
              </div>
           </div>

           <div className="flex justify-between items-center pt-2 border-t border-base-300">
              <span className="text-sm opacity-80">Auto-start Metrónomo</span>
              <input type="checkbox" className="toggle toggle-primary" checked={ex.autoStart} onChange={(e) => update({ autoStart: e.target.checked })} />
           </div>
        </div>

        {/* Comment Card */}
        <div className="card bg-base-200 shadow-sm p-4 border border-base-300">
           <span className="font-bold text-sm mb-2 opacity-60 uppercase">Notas & Recursos</span>
           <textarea className="textarea textarea-bordered bg-base-100 w-full focus:textarea-primary" rows="3" 
                     placeholder="Pega enlaces de YouTube o Imágenes aquí..." 
                     value={ex.comment} onChange={(e) => update({ comment: e.target.value })}></textarea>
           {parseComment(ex.comment, setLightboxUrl)}
        </div>
      </div>
    </div>
  );
};

const CreateModal = () => {
  const { addExercise } = useAppStore();
  const [form, setForm] = useState({ title: '', bpm: 100, min: 2, sec: 0, reps: 1, autoStart: true });

  const submit = () => {
    addExercise({ ...form, durationSec: (form.min * 60) + form.sec });
    document.getElementById('create_modal').close();
    setForm({ title: '', bpm: 100, min: 2, sec: 0, reps: 1, autoStart: true });
  };

  const Row = ({ label, children }) => <div className="flex justify-between items-center py-2">{children}</div>;
  const Stepper = ({ val, onDec, onInc, label }) => (
    <div className="flex items-center gap-4">
      <span className="text-base-content/70 w-20">{label}</span>
      <div className="join border border-base-300">
        <button className="join-item btn btn-xs btn-ghost" onClick={onDec}>-</button>
        <span className="join-item flex items-center px-3 text-sm font-mono">{val}</span>
        <button className="join-item btn btn-xs btn-ghost" onClick={onInc}>+</button>
      </div>
    </div>
  );

  return (
    <dialog id="create_modal" className="modal modal-bottom sm:modal-middle">
      <div className="modal-box">
        <h3 className="font-bold text-lg mb-4">Nuevo Ejercicio</h3>
        <input className="input input-bordered w-full mb-6 focus:input-primary font-bold text-lg" placeholder="Título del ejercicio" 
               value={form.title} onChange={e => setForm({...form, title: e.target.value})} autoFocus />
        
        <div className="space-y-1">
          <Row><Stepper label="Minutos" val={form.min} onDec={() => setForm(f=>({...f, min: Math.max(0, f.min-1)}))} onInc={() => setForm(f=>({...f, min: f.min+1}))} /></Row>
          <Row><Stepper label="Segundos" val={form.sec} onDec={() => setForm(f=>({...f, sec: Math.max(0, f.sec-5)}))} onInc={() => setForm(f=>({...f, sec: f.sec+5}))} /></Row>
          <Row><Stepper label="BPM" val={form.bpm} onDec={() => setForm(f=>({...f, bpm: Math.max(1, f.bpm-5)}))} onInc={() => setForm(f=>({...f, bpm: f.bpm+5}))} /></Row>
          <Row>
             <span className="text-base-content/70">Auto-start</span>
             <input type="checkbox" className="toggle toggle-sm toggle-primary" checked={form.autoStart} onChange={e=>setForm({...form, autoStart: e.target.checked})} />
          </Row>
        </div>

        <div className="modal-action">
          <form method="dialog">
            <button className="btn">Cancelar</button>
            <button className="btn btn-primary ml-2" onClick={(e) => { e.preventDefault(); submit(); }} disabled={!form.title}>Crear</button>
          </form>
        </div>
      </div>
      <form method="dialog" className="modal-backdrop"><button>close</button></form>
    </dialog>
  );
};

// --- MAIN APP COMPONENT ---

export default function MusicRoutineApp() {
  const { view, isSidebarOpen, setSidebarOpen, lightboxUrl, setLightboxUrl, tick, routines, currentRoutineId, setCurrentRoutineId, addRoutine, deleteRoutine, importRoutines } = useAppStore();

  // Tick Interval (The heartbeat of the app)
  useEffect(() => {
    const interval = setInterval(tick, 1000); // UI updates every second
    return () => clearInterval(interval);
  }, [tick]);

  // Export Logic
  const handleExport = () => {
    const blob = new Blob([JSON.stringify(routines, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `backup_${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => { try { importRoutines(JSON.parse(ev.target.result)); alert("Importado!"); } catch (err) { alert("Error JSON"); } };
    reader.readAsText(file);
  };

  return (
    <div className="drawer h-screen w-screen font-sans bg-base-100 text-base-content">
      <input id="my-drawer" type="checkbox" className="drawer-toggle" checked={isSidebarOpen} onChange={(e) => setSidebarOpen(e.target.checked)} />
      
      <div className="drawer-content flex flex-col h-full relative overflow-hidden">
        {view === 'dashboard' ? <Dashboard /> : <DetailView />}
        <CreateModal />
        
        {/* Global Lightbox */}
        {lightboxUrl && (
          <div className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4 cursor-zoom-out animate-in fade-in duration-200" onClick={() => setLightboxUrl(null)}>
            <img src={lightboxUrl} className="max-w-full max-h-full rounded shadow-2xl" />
            <button className="absolute top-4 right-4 text-white btn btn-circle btn-ghost"><X /></button>
          </div>
        )}
      </div>

      <div className="drawer-side z-50">
        <label htmlFor="my-drawer" className="drawer-overlay"></label>
        <div className="menu p-4 w-80 min-h-full bg-primary text-primary-content flex flex-col shadow-2xl">
          <h2 className="text-2xl font-bold mb-6 px-2">Mis Rutinas</h2>
          <ul className="space-y-2 flex-1 overflow-y-auto">
            {routines.map(r => (
              <li key={r.id}>
                <a onClick={() => { setCurrentRoutineId(r.id); setSidebarOpen(false); }} 
                   className={classNames("justify-between", { "bg-white/20 font-bold": r.id === currentRoutineId })}>
                  {r.name}
                  {routines.length > 1 && (
                    <button className="btn btn-ghost btn-xs btn-circle text-white/50 hover:text-white hover:bg-red-700" 
                            onClick={(e) => { e.stopPropagation(); if (confirm("¿Borrar?")) deleteRoutine(r.id); }}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </a>
              </li>
            ))}
          </ul>
          
          <div className="divider before:bg-white/20 after:bg-white/20"></div>
          
          <div className="space-y-3 pb-safe">
            <button className="btn btn-ghost w-full justify-start gap-3 hover:bg-white/10" onClick={() => { const n = prompt("Nombre:"); if (n) addRoutine(n); }}>
              <Plus size={18} /> Nueva Rutina
            </button>
            <button className="btn btn-ghost w-full justify-start gap-3 hover:bg-white/10" onClick={handleExport}>
              <FileDown size={18} /> Exportar Backup
            </button>
            <label className="btn btn-ghost w-full justify-start gap-3 hover:bg-white/10 cursor-pointer">
              <FileUp size={18} /> Importar Backup
              <input type="file" className="hidden" accept=".json" onChange={handleImport} />
            </label>
            <div className="text-xs text-center opacity-40 mt-2">vProfessional.Refactor</div>
          </div>
        </div>
      </div>
    </div>
  );
}