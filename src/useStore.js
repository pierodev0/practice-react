import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { audioEngine } from './audioEngine';

const initialExercises = [
  { id: 1, title: 'Major Scale', bpm: 80, durationSec: 10, remainingSec: 10, completed: false, autoStart: true, archived: false, reps: 1, currentRep: 1, comment: "Sheet: https://jtgt-static.b-cdn.net/images/modules/INT1/IM-113-MajorScale-P1.jpg" },
  { id: 2, title: 'YouTube Test', bpm: 120, durationSec: 60, remainingSec: 60, completed: false, autoStart: false, archived: false, reps: 1, currentRep: 1, comment: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }
];

export const useAppStore = create(
  persist(
    (set, get) => ({
      // --- DATA ---
      routines: [{ id: 'default', name: 'Rutina Principal', exercises: initialExercises }],
      currentRoutineId: 'default',
      
      // --- UI STATE ---
      view: 'dashboard', // 'dashboard' | 'details'
      viewingExerciseId: null,
      isSidebarOpen: false,
      lightboxUrl: null,

      // --- PLAYBACK STATE ---
      isPlaying: false,
      isAudioOn: false,
      activeExerciseId: null,
      globalSeconds: 0,
      globalBpm: 120,
      autoplay: true,

      // --- ACTIONS ---
      
      // Navigation
      setView: (view) => set({ view }),
      setViewingExerciseId: (id) => set({ viewingExerciseId: id }),
      setSidebarOpen: (isOpen) => set({ isSidebarOpen: isOpen }),
      setLightboxUrl: (url) => set({ lightboxUrl: url }),
      setCurrentRoutineId: (id) => set({ currentRoutineId: id, isPlaying: false, activeExerciseId: null }),

      // Playback Controls
      toggleGlobalPlay: async () => {
        const { isPlaying, activeExerciseId, routines, currentRoutineId, isAudioOn } = get();
        
        if (!isPlaying) {
          await audioEngine.init();
          // Si no hay ejercicio activo, solo es metrónomo global
          audioEngine.mute(!isAudioOn); 
          audioEngine.start();
          set({ isPlaying: true });
        } else {
          audioEngine.stop();
          set({ isPlaying: false });
        }
      },

      playExercise: async (id) => {
        const { routines, currentRoutineId } = get();
        const routine = routines.find(r => r.id === currentRoutineId);
        const ex = routine.exercises.find(e => e.id === id);
        
        await audioEngine.init();
        
        // Reset logic if finished
        if (ex.remainingSec <= 0) {
            get().updateExercise(id, { remainingSec: ex.durationSec, completed: false });
        }

        set({ 
          activeExerciseId: id, 
          isPlaying: true, 
          globalBpm: ex.bpm,
          isAudioOn: ex.autoStart 
        });

        audioEngine.setBpm(ex.bpm);
        audioEngine.mute(!ex.autoStart);
        audioEngine.start();
      },

      pauseRoutine: () => {
        audioEngine.stop();
        set({ isPlaying: false });
      },

      resetRoutine: () => {
        audioEngine.stop();
        const { routines, currentRoutineId } = get();
        const newRoutines = routines.map(r => {
          if (r.id !== currentRoutineId) return r;
          return {
            ...r,
            exercises: r.exercises.map(e => ({ ...e, completed: false, remainingSec: e.durationSec, currentRep: 1 }))
          };
        });
        set({ isPlaying: false, activeExerciseId: null, globalSeconds: 0, routines: newRoutines });
      },

      toggleAudio: () => {
        const newState = !get().isAudioOn;
        set({ isAudioOn: newState });
        audioEngine.mute(!newState);
      },

      setBpm: (bpm) => {
        set({ globalBpm: bpm });
        if (get().isPlaying) audioEngine.setBpm(bpm);
        // Si hay ejercicio activo, actualizar su BPM también
        const { activeExerciseId } = get();
        if (activeExerciseId) {
            get().updateExercise(activeExerciseId, { bpm });
        }
      },

      // Tick System (Called by interval in App.jsx)
      tick: () => {
        const { isPlaying, activeExerciseId, routines, currentRoutineId, autoplay } = get();
        if (!isPlaying) return;

        set((state) => ({ globalSeconds: state.globalSeconds + 1 }));

        if (activeExerciseId) {
           const routine = routines.find(r => r.id === currentRoutineId);
           const ex = routine.exercises.find(e => e.id === activeExerciseId);
           
           if (ex && ex.remainingSec > 0) {
             get().updateExercise(activeExerciseId, { remainingSec: ex.remainingSec - 1 });
           } else if (ex) {
             // Logic for completion/reps
             if (ex.currentRep < ex.reps) {
                 audioEngine.playBell();
                 get().updateExercise(activeExerciseId, { currentRep: ex.currentRep + 1, remainingSec: ex.durationSec });
             } else if (!ex.completed) {
                 audioEngine.playBell();
                 get().updateExercise(activeExerciseId, { completed: true, remainingSec: 0 });
                 
                 // Autoplay Logic
                 if (autoplay) {
                    const visible = routine.exercises.filter(e => !e.archived);
                    const idx = visible.findIndex(e => e.id === activeExerciseId);
                    if (idx < visible.length - 1) {
                        setTimeout(() => get().playExercise(visible[idx + 1].id), 1500);
                    } else {
                        get().pauseRoutine();
                        set({ activeExerciseId: null });
                        alert("Rutina Completada");
                    }
                 } else {
                     get().pauseRoutine();
                 }
             }
           }
        }
      },

      // CRUD Operations
      updateExercise: (id, data) => set((state) => ({
        routines: state.routines.map(r => 
          r.id === state.currentRoutineId 
          ? { ...r, exercises: r.exercises.map(e => e.id === id ? { ...e, ...data } : e) } 
          : r
        )
      })),

      addExercise: (data) => set((state) => {
         const newEx = { id: Date.now(), ...data, remainingSec: data.durationSec, completed: false, currentRep: 1, comment: "", archived: false };
         return {
            routines: state.routines.map(r => r.id === state.currentRoutineId ? { ...r, exercises: [...r.exercises, newEx] } : r)
         };
      }),

      reorderExercises: (startIndex, endIndex) => set((state) => {
        const routine = state.routines.find(r => r.id === state.currentRoutineId);
        const exercises = [...routine.exercises];
        
        // Handle visible vs archived separation logic internally if needed, 
        // simplified here to basic reorder of list presented
        const visible = exercises.filter(e => !e.archived);
        const archived = exercises.filter(e => e.archived);
        
        const [removed] = visible.splice(startIndex, 1);
        visible.splice(endIndex, 0, removed);
        
        return {
            routines: state.routines.map(r => r.id === state.currentRoutineId ? { ...r, exercises: [...visible, ...archived] } : r)
        };
      }),
      
      deleteExercise: (id) => set(state => ({
          routines: state.routines.map(r => r.id === state.currentRoutineId ? { ...r, exercises: r.exercises.filter(e => e.id !== id)} : r)
      })),

      duplicateExercise: (ex) => set(state => ({
          routines: state.routines.map(r => r.id === state.currentRoutineId ? {
              ...r, exercises: [...r.exercises, { ...ex, id: Date.now(), title: ex.title + ' (Copy)', completed: false, remainingSec: ex.durationSec }]
          } : r)
      })),

      addRoutine: (name) => set(state => ({ routines: [...state.routines, { id: Date.now().toString(), name, exercises: [] }] })),
      deleteRoutine: (id) => set(state => ({ routines: state.routines.filter(r => r.id !== id) })),
      importRoutines: (data) => set({ routines: data, currentRoutineId: data[0]?.id || 'default' }),
    }),
    {
      name: 'music-routine-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ routines: state.routines, currentRoutineId: state.currentRoutineId, autoplay: state.autoplay }), // Only persist data
    }
  )
);