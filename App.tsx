
import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import WeightChart from './components/WeightChart';
import { Pet, PetSpecies, HealthRecord, Message } from './types';
import { getPetAdvice, generateHealthSummary } from './services/geminiService';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [pets, setPets] = useState<Pet[]>([]);
  const [selectedPetId, setSelectedPetId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  
  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPet, setEditingPet] = useState<Partial<Pet> | null>(null);
  const [isHealthModalOpen, setIsHealthModalOpen] = useState(false);
  const [isSignatureModalOpen, setIsSignatureModalOpen] = useState(false);
  const [isCardPreviewOpen, setIsCardPreviewOpen] = useState(false);
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
  const [viewingRecord, setViewingRecord] = useState<HealthRecord | null>(null);
  const [healthSummary, setHealthSummary] = useState<{status: string, recommendations: string[], insight: string} | null>(null);
  
  // Health Filter State
  const [activeHealthFilter, setActiveHealthFilter] = useState('Todos');
  const [newHealthRecord, setNewHealthRecord] = useState<Partial<HealthRecord>>({
    type: 'Vacina', title: '', date: new Date().toISOString().split('T')[0], notes: '', completed: false
  });

  // Signature Pad State
  const [signingRecordId, setSigningRecordId] = useState<string | null>(null);
  const [vetName, setVetName] = useState('');
  const [vetCRMV, setVetCRMV] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedPets = localStorage.getItem('petcare_guru_pets');
    if (savedPets) {
      const parsed = JSON.parse(savedPets);
      setPets(parsed);
      if (parsed.length > 0) setSelectedPetId(parsed[0].id);
    } else {
      const initialPets: Pet[] = [{
        id: '1', name: 'Bolinha', species: PetSpecies.DOG, breed: 'Golden Retriever', birthDate: '2020-05-15',
        weightHistory: [{ date: 'Jan', weight: 28 }, { date: 'Fev', weight: 29.5 }, { date: 'Mar', weight: 30.2 }],
        healthRecords: [
          { id: 'h1', type: 'Vacina', title: 'V10 (Polivalente)', date: '2024-03-01', completed: true, notes: 'Aplicada sem reações.', vetName: 'Dr. Silva', vetCRMV: 'SP-12345', signedAt: '2024-03-01' },
          { id: 'h2', type: 'Vermífugo', title: 'Bravecto', date: '2024-06-01', completed: false }
        ]
      }];
      setPets(initialPets);
      setSelectedPetId(initialPets[0].id);
      localStorage.setItem('petcare_guru_pets', JSON.stringify(initialPets));
    }
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const selectedPet = pets.find(p => p.id === selectedPetId);

  const handlePrint = () => {
    // Garante que o navegador dispare a impressão do que estiver visível no @media print
    window.print();
  };

  const handleGenerateSummary = async () => {
    if (!selectedPet) return;
    setIsTyping(true);
    try {
      const summary = await generateHealthSummary(selectedPet);
      setHealthSummary(summary);
      setIsSummaryModalOpen(true);
    } catch (e) {
      console.error(e);
      alert("Chave de API necessária para gerar relatório inteligente.");
    } finally {
      setIsTyping(false);
    }
  };

  const saveToStorage = (updatedPets: Pet[]) => {
    setPets(updatedPets);
    localStorage.setItem('petcare_guru_pets', JSON.stringify(updatedPets));
  };

  // Signature Logic
  const startDrawing = (e: any) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
    ctx?.beginPath();
    ctx?.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: any) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
    ctx!.lineWidth = 3;
    ctx!.lineCap = 'round';
    ctx!.strokeStyle = '#000000';
    ctx?.lineTo(x, y);
    ctx?.stroke();
  };

  const handleSignRecord = () => {
    if (!canvasRef.current || !signingRecordId || !vetName || !vetCRMV) return;
    const signature = canvasRef.current.toDataURL();
    const updatedPets = pets.map(p => {
      if (p.id === selectedPetId) {
        return {
          ...p,
          healthRecords: p.healthRecords.map(r => r.id === signingRecordId ? 
            { ...r, completed: true, signature, vetName, vetCRMV, signedAt: new Date().toISOString().split('T')[0] } : r)
        };
      }
      return p;
    });
    saveToStorage(updatedPets);
    setIsSignatureModalOpen(false);
    setSigningRecordId(null);
  };

  const handleSavePet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPet?.name) return;
    const petToSave = { ...editingPet, id: editingPet.id || Date.now().toString() } as Pet;
    const updatedPets = editingPet.id ? pets.map(p => p.id === editingPet.id ? petToSave : p) : [...pets, petToSave];
    saveToStorage(updatedPets);
    setIsModalOpen(false);
  };

  const handleSaveHealthRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPetId || !newHealthRecord.title) return;
    const record = { ...newHealthRecord, id: Date.now().toString() } as HealthRecord;
    const updatedPets = pets.map(p => p.id === selectedPetId ? { ...p, healthRecords: [record, ...p.healthRecords] } : p);
    saveToStorage(updatedPets);
    setIsHealthModalOpen(false);
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !selectedPet) return;
    const userMsg: Message = { role: 'user', text: inputMessage, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setIsTyping(true);
    try {
      const response = await getPetAdvice(selectedPet, inputMessage, messages.map(m => ({ role: m.role, text: m.text })));
      setMessages(prev => [...prev, { role: 'model', text: response || 'Erro ao processar.', timestamp: Date.now() }]);
    } catch (e) { console.error(e); } finally { setIsTyping(false); }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="flex-1 md:ml-64 p-4 md:p-8 pb-24">
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
               <div>
                  <h2 className="text-3xl font-fredoka font-bold text-slate-800">Início</h2>
                  <p className="text-slate-500 text-sm">Controle completo de {selectedPet?.name || 'seus pets'}.</p>
               </div>
               <div className="flex gap-2">
                 {selectedPet && (
                   <button 
                    onClick={handleGenerateSummary}
                    disabled={isTyping}
                    className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all disabled:opacity-50"
                   >
                     {isTyping ? 'Gerando...' : '📄 Relatório Geral IA'}
                   </button>
                 )}
               </div>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
               <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                  <h3 className="font-bold text-lg text-slate-700 mb-4 flex items-center gap-2"><span>⚖️</span> Evolução do Peso</h3>
                  {selectedPet && <WeightChart data={selectedPet.weightHistory} />}
               </div>
               <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                  <h3 className="font-bold text-lg text-slate-700 mb-4 flex items-center gap-2"><span>📅</span> Pendências</h3>
                  <div className="space-y-3">
                    {selectedPet?.healthRecords.filter(r => !r.completed).slice(0, 3).map(r => (
                      <div key={r.id} className="p-4 bg-slate-50 rounded-2xl flex justify-between items-center border border-slate-100">
                        <p className="font-bold text-slate-700">{r.title}</p>
                        <span className="text-xs font-bold text-indigo-600 uppercase">{r.type}</span>
                      </div>
                    ))}
                    {(!selectedPet || selectedPet.healthRecords.filter(r => !r.completed).length === 0) && (
                      <p className="text-center text-slate-400 py-10 italic">Tudo em dia por aqui! 🐾</p>
                    )}
                  </div>
               </div>
            </div>
          </div>
        )}

        {activeTab === 'health' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-slate-800 font-fredoka">Prontuário Digital</h2>
              <div className="flex gap-2">
                <button onClick={() => setIsCardPreviewOpen(true)} className="bg-emerald-50 text-emerald-600 px-4 py-2 rounded-xl font-bold border border-emerald-100">📜 Carteira</button>
                <button onClick={() => setIsHealthModalOpen(true)} className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-bold">+ Registro</button>
              </div>
            </div>
            
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex gap-2 overflow-x-auto">
                {['Todos', 'Vacinas', 'Vermífugos', 'Consultas'].map(f => (
                  <button key={f} onClick={() => setActiveHealthFilter(f)} className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all ${activeHealthFilter === f ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-500'}`}>{f}</button>
                ))}
              </div>
              <div className="divide-y divide-slate-100">
                {selectedPet?.healthRecords.filter(r => activeHealthFilter === 'Todos' || r.type + 's' === activeHealthFilter.slice(0,-1) + 'as' || r.type === activeHealthFilter.slice(0,-1)).map(record => (
                  <div key={record.id} onClick={() => setViewingRecord(record)} className="p-5 flex items-center gap-4 hover:bg-slate-50 transition-colors cursor-pointer group">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shrink-0 ${record.completed ? 'bg-slate-100 text-slate-400' : 'bg-indigo-50 text-indigo-600'}`}>
                      {record.type === 'Vacina' ? '💉' : '💊'}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-slate-700">{record.title}</h4>
                      <p className="text-xs text-slate-400">{new Date(record.date).toLocaleDateString('pt-BR')}</p>
                    </div>
                    {record.type === 'Vacina' && !record.signature && (
                      <button onClick={(e) => { e.stopPropagation(); setSigningRecordId(record.id); setIsSignatureModalOpen(true); }} className="bg-indigo-50 text-indigo-600 text-[10px] px-3 py-1.5 rounded-lg font-bold no-print">Assinar</button>
                    )}
                    {record.signature && <span className="bg-emerald-100 text-emerald-700 text-[8px] px-2 py-1 rounded-full font-black uppercase">Validado</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="h-[calc(100vh-160px)] flex flex-col bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
             <div className="p-5 bg-indigo-600 text-white font-bold flex items-center gap-3"><span className="text-xl">🤖</span> Pet Guru IA</div>
             <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50">
                {messages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400"><span className="text-5xl mb-4">🩺</span><p>Como posso ajudar você e o {selectedPet?.name || 'seu pet'} hoje?</p></div>
                )}
                {messages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`p-4 rounded-3xl max-w-[80%] text-sm leading-relaxed shadow-sm ${m.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-white text-black border border-slate-200'}`}>{m.text}</div>
                  </div>
                ))}
                {isTyping && <div className="text-slate-400 text-xs italic ml-4 animate-pulse">Guru está digitando...</div>}
                <div ref={chatEndRef} />
             </div>
             <div className="p-4 bg-white border-t flex gap-2">
                <input type="text" value={inputMessage} onChange={e => setInputMessage(e.target.value)} onKeyPress={e => e.key === 'Enter' && handleSendMessage()} className="flex-1 p-4 bg-white border border-slate-200 rounded-2xl text-black focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Pergunte sobre alimentação, vacinas ou comportamento..." />
                <button onClick={handleSendMessage} className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100">Enviar</button>
             </div>
          </div>
        )}

        {activeTab === 'pets' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pets.map(p => (
              <div key={p.id} className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col group hover:shadow-2xl transition-all">
                <div className="w-20 h-20 rounded-3xl bg-indigo-50 flex items-center justify-center text-4xl mb-6">{p.species === PetSpecies.DOG ? '🐶' : '🐱'}</div>
                <h3 className="text-2xl font-bold text-slate-800 font-fredoka">{p.name}</h3>
                <p className="text-slate-400 text-sm font-medium uppercase tracking-widest mb-6">{p.breed}</p>
                <button onClick={() => { setSelectedPetId(p.id); setActiveTab('dashboard'); }} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold hover:bg-indigo-600 transition-colors">Ver Perfil</button>
              </div>
            ))}
            <button onClick={() => { setEditingPet({ name: '', breed: '', species: PetSpecies.DOG, birthDate: '', weightHistory: [], healthRecords: [] }); setIsModalOpen(true); }} className="border-4 border-dashed border-slate-100 rounded-[2.5rem] p-8 flex flex-col items-center justify-center text-slate-300 hover:text-indigo-500 hover:border-indigo-100 transition-all bg-white/50 group">
               <span className="text-5xl mb-4 group-hover:scale-125 transition-transform">➕</span>
               <span className="font-bold">Adicionar Novo Pet</span>
            </button>
          </div>
        )}
      </main>

      {/* RENDERIZADOR DE PDF - RELATÓRIO GERAL */}
      {isSummaryModalOpen && healthSummary && selectedPet && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md printable-modal-overlay" onClick={() => setIsSummaryModalOpen(false)}>
           <div className="bg-white w-full max-w-2xl max-h-[90vh] rounded-[2rem] shadow-2xl overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b flex justify-between items-center no-print bg-white">
                 <h3 className="font-bold text-slate-800">Visualização do Relatório</h3>
                 <button onClick={() => setIsSummaryModalOpen(false)} className="text-slate-400 text-xl">✕</button>
              </div>
              <div className="flex-1 overflow-y-auto p-12 printable-content bg-white" id="printable-summary">
                 <div className="text-center border-b-4 border-indigo-600 pb-8 mb-10">
                    <h1 className="text-4xl font-fredoka font-bold text-indigo-600">PetCare Guru - Relatório</h1>
                    <p className="text-xs text-slate-400 uppercase tracking-widest mt-2">Documento Analítico de Saúde • {new Date().toLocaleDateString('pt-BR')}</p>
                 </div>
                 <div className="grid grid-cols-2 gap-8 mb-10">
                    <div className="bg-slate-50 p-6 rounded-3xl border">
                       <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Paciente</p>
                       <p className="text-2xl font-bold text-slate-900 font-fredoka">{selectedPet.name}</p>
                       <p className="text-sm text-slate-600">{selectedPet.breed} • {selectedPet.species}</p>
                    </div>
                    <div className="bg-indigo-50 p-6 rounded-3xl border border-indigo-100">
                       <p className="text-[10px] font-bold text-indigo-400 uppercase mb-2">Diagnóstico IA</p>
                       <p className="text-lg font-bold text-indigo-800 leading-tight">{healthSummary.status}</p>
                    </div>
                 </div>
                 <div className="space-y-8">
                    <div>
                       <h4 className="font-bold text-slate-800 border-l-4 border-indigo-600 pl-4 mb-4 uppercase text-xs">Recomendações Próximas</h4>
                       <ul className="space-y-3">
                          {healthSummary.recommendations.map((rec, i) => (
                             <li key={i} className="flex gap-4 text-sm text-slate-700 bg-slate-50 p-4 rounded-2xl border">
                                <span className="text-indigo-600 font-bold">✓</span> {rec}
                             </li>
                          ))}
                       </ul>
                    </div>
                    <div className="bg-amber-50 p-6 rounded-3xl border border-amber-100">
                       <h4 className="text-[10px] font-bold text-amber-600 uppercase mb-2">Insight de Bem-Estar</h4>
                       <p className="text-sm text-amber-900 leading-relaxed italic">"{healthSummary.insight}"</p>
                    </div>
                 </div>
                 <div className="mt-20 pt-10 border-t border-slate-100 text-center text-[9px] text-slate-300 font-bold uppercase tracking-widest">
                    Gerado digitalmente via PetCare Guru IA • Documento Informativo
                 </div>
              </div>
              <div className="p-8 border-t bg-slate-50 no-print">
                 <button onClick={handlePrint} className="w-full bg-indigo-600 text-white py-5 rounded-2xl font-bold shadow-xl shadow-indigo-100 text-lg hover:bg-indigo-700">📥 Salvar em PDF / Imprimir</button>
              </div>
           </div>
        </div>
      )}

      {/* RENDERIZADOR DE PDF - CARTEIRA DE VACINAÇÃO */}
      {isCardPreviewOpen && selectedPet && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md printable-modal-overlay" onClick={() => setIsCardPreviewOpen(false)}>
           <div className="bg-white w-full max-w-2xl max-h-[90vh] rounded-[2rem] shadow-2xl overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b flex justify-between items-center no-print bg-white">
                 <h3 className="font-bold text-slate-800">Carteira Digital</h3>
                 <button onClick={() => setIsCardPreviewOpen(false)} className="text-slate-400 text-xl">✕</button>
              </div>
              <div className="flex-1 overflow-y-auto p-12 printable-content bg-white" id="printable-card">
                 <div className="text-center border-b-8 border-emerald-600 pb-10 mb-10">
                    <h1 className="text-5xl font-fredoka font-bold text-emerald-600">Cartão de Imunização</h1>
                    <p className="text-sm text-slate-400 uppercase tracking-[0.5em] mt-3 font-medium">Controle Oficial de Saúde Animal</p>
                 </div>
                 <div className="bg-slate-900 text-white p-8 rounded-[2rem] flex justify-between items-center mb-10">
                    <div>
                       <p className="text-[10px] text-emerald-400 font-black uppercase mb-2 tracking-widest">Identificação do Animal</p>
                       <p className="text-4xl font-fredoka font-bold">{selectedPet.name}</p>
                       <p className="text-emerald-100 opacity-60 text-sm mt-1">{selectedPet.species} • {selectedPet.breed}</p>
                    </div>
                    <div className="text-right">
                       <p className="text-[10px] text-emerald-400 font-black uppercase mb-1">Nascimento</p>
                       <p className="text-xl font-bold">{new Date(selectedPet.birthDate).toLocaleDateString('pt-BR')}</p>
                    </div>
                 </div>
                 <div className="border-4 border-slate-100 rounded-[2rem] overflow-hidden">
                    <table className="w-full">
                       <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 font-black">
                          <tr><th className="p-5 text-left">Vacina</th><th className="p-5 text-left">Data</th><th className="p-5 text-center">Assinatura</th></tr>
                       </thead>
                       <tbody className="divide-y divide-slate-100">
                          {selectedPet.healthRecords.filter(r => r.type === 'Vacina' && r.completed).map(r => (
                             <tr key={r.id}>
                                <td className="p-6 font-bold text-slate-800">{r.title}</td>
                                <td className="p-6 text-slate-500">{new Date(r.date).toLocaleDateString('pt-BR')}</td>
                                <td className="p-6 text-center">
                                   {r.signature ? <img src={r.signature} className="h-10 mx-auto mix-blend-multiply" /> : <span className="text-slate-200">---</span>}
                                </td>
                             </tr>
                          ))}
                       </tbody>
                    </table>
                 </div>
              </div>
              <div className="p-8 border-t bg-slate-50 no-print">
                 <button onClick={handlePrint} className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-bold shadow-xl shadow-emerald-100 text-lg hover:bg-emerald-700">📥 Exportar Carteira PDF</button>
              </div>
           </div>
        </div>
      )}

      {/* RENDERIZADOR DE PDF - LAUDO ÚNICO */}
      {viewingRecord && selectedPet && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md printable-modal-overlay" onClick={() => setViewingRecord(null)}>
           <div className="bg-white w-full max-w-xl max-h-[90vh] rounded-[2rem] shadow-2xl overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
              <div className="p-6 border-b flex justify-between items-center no-print bg-white">
                 <h3 className="font-bold text-slate-800">Detalhes do Registro</h3>
                 <button onClick={() => setViewingRecord(null)} className="text-slate-400 text-xl">✕</button>
              </div>
              <div className="flex-1 overflow-y-auto p-12 printable-content bg-white" id="printable-record">
                 <div className="flex justify-between items-start border-b-2 border-indigo-600 pb-8 mb-8">
                    <div>
                       <h1 className="text-3xl font-fredoka font-bold text-indigo-600">Laudo Veterinário</h1>
                       <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">ID: {viewingRecord.id}</p>
                    </div>
                    <p className="text-sm font-bold text-slate-700">{new Date(viewingRecord.date).toLocaleDateString('pt-BR')}</p>
                 </div>
                 <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="bg-slate-50 p-4 rounded-2xl border"><p className="text-[8px] font-bold text-slate-400 uppercase mb-1">Paciente</p><p className="font-bold">{selectedPet.name}</p></div>
                    <div className="bg-slate-50 p-4 rounded-2xl border"><p className="text-[8px] font-bold text-slate-400 uppercase mb-1">Tipo</p><p className="font-bold">{viewingRecord.type}</p></div>
                 </div>
                 <div className="mb-10">
                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-2 tracking-widest">Procedimento Realizado</p>
                    <p className="text-2xl font-bold text-slate-900 mb-4">{viewingRecord.title}</p>
                    <div className="bg-white p-6 rounded-2xl border text-sm text-slate-600 leading-relaxed min-h-[150px]">
                       {viewingRecord.notes || "Sem observações adicionais registradas."}
                    </div>
                 </div>
                 {viewingRecord.signature && (
                    <div className="flex flex-col items-center pt-10 border-t border-slate-50">
                       <img src={viewingRecord.signature} className="h-20 mb-3 mix-blend-multiply" />
                       <p className="font-bold text-slate-800">{viewingRecord.vetName}</p>
                       <p className="text-[10px] text-slate-400 font-bold uppercase">CRMV: {viewingRecord.vetCRMV}</p>
                    </div>
                 )}
              </div>
              <div className="p-8 border-t bg-slate-50 no-print">
                 <button onClick={handlePrint} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-bold shadow-xl shadow-slate-200 text-lg hover:bg-slate-800">📥 Imprimir Laudo</button>
              </div>
           </div>
        </div>
      )}

      {/* MODAL DE ASSINATURA */}
      {isSignatureModalOpen && (
        <div className="fixed inset-0 z-[180] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsSignatureModalOpen(false)}>
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b flex justify-between items-center"><h3 className="font-bold text-slate-800">Assinatura Digital</h3><button onClick={() => setIsSignatureModalOpen(false)} className="text-slate-400">✕</button></div>
            <div className="p-6 space-y-4">
              <input type="text" value={vetName} onChange={e => setVetName(e.target.value)} className="w-full p-4 bg-white border border-slate-200 rounded-2xl text-black focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Nome do Veterinário" />
              <input type="text" value={vetCRMV} onChange={e => setVetCRMV(e.target.value)} className="w-full p-4 bg-white border border-slate-200 rounded-2xl text-black focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="CRMV (Ex: SP-12345)" />
              <div className="bg-slate-50 rounded-2xl border-2 border-slate-100 overflow-hidden">
                <canvas ref={canvasRef} width={400} height={150} className="w-full h-[150px] cursor-crosshair touch-none" onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={() => setIsDrawing(false)} onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={() => setIsDrawing(false)} />
              </div>
              <button onClick={handleSignRecord} className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-lg">Validar Assinatura</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NOVO PET */}
      {isModalOpen && editingPet && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}>
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl p-8" onClick={e => e.stopPropagation()}>
            <h3 className="text-2xl font-bold text-slate-800 font-fredoka mb-6">Cadastro de Pet</h3>
            <form onSubmit={handleSavePet} className="space-y-4">
              <input type="text" required value={editingPet.name || ''} onChange={e => setEditingPet({...editingPet, name: e.target.value})} className="w-full p-4 bg-white border border-slate-200 rounded-2xl text-black focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Nome do Pet" />
              <select value={editingPet.species || PetSpecies.DOG} onChange={e => setEditingPet({...editingPet, species: e.target.value as PetSpecies})} className="w-full p-4 bg-white border border-slate-200 rounded-2xl text-black outline-none">
                 {Object.values(PetSpecies).map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <input type="text" value={editingPet.breed || ''} onChange={e => setEditingPet({...editingPet, breed: e.target.value})} className="w-full p-4 bg-white border border-slate-200 rounded-2xl text-black outline-none" placeholder="Raça" />
              <input type="date" value={editingPet.birthDate || ''} onChange={e => setEditingPet({...editingPet, birthDate: e.target.value})} className="w-full p-4 bg-white border border-slate-200 rounded-2xl text-black outline-none" />
              <button type="submit" className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-xl shadow-indigo-100 mt-4">Salvar Membro da Família</button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL NOVO REGISTRO SAÚDE */}
      {isHealthModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm" onClick={() => setIsHealthModalOpen(false)}>
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl p-8" onClick={e => e.stopPropagation()}>
             <h3 className="text-2xl font-bold text-slate-800 mb-6">Novo Registro</h3>
             <form onSubmit={handleSaveHealthRecord} className="space-y-4">
                <select value={newHealthRecord.type} onChange={e => setNewHealthRecord({...newHealthRecord, type: e.target.value as any})} className="w-full p-4 bg-white border border-slate-200 rounded-2xl text-black outline-none">
                    <option value="Vacina">💉 Vacina</option>
                    <option value="Vermífugo">💊 Vermífugo</option>
                    <option value="Consulta">📅 Consulta</option>
                </select>
                <input type="text" required value={newHealthRecord.title} onChange={e => setNewHealthRecord({...newHealthRecord, title: e.target.value})} className="w-full p-4 bg-white border border-slate-200 rounded-2xl text-black outline-none" placeholder="Título (Ex: Raiva Lote #22)" />
                <input type="date" required value={newHealthRecord.date} onChange={e => setNewHealthRecord({...newHealthRecord, date: e.target.value})} className="w-full p-4 bg-white border border-slate-200 rounded-2xl text-black outline-none" />
                <textarea value={newHealthRecord.notes} onChange={e => setNewHealthRecord({...newHealthRecord, notes: e.target.value})} className="w-full p-4 bg-white border border-slate-200 rounded-2xl text-black outline-none" placeholder="Observações..." rows={3} />
                <button type="submit" className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-xl shadow-indigo-100 mt-4">Adicionar ao Prontuário</button>
             </form>
          </div>
        </div>
      )}

      {/* NAVEGAÇÃO MOBILE */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t p-3 flex justify-around shadow-2xl no-print z-50">
        {[{ id: 'dashboard', icon: '🏠' }, { id: 'health', icon: '💉' }, { id: 'chat', icon: '🤖' }, { id: 'pets', icon: '❤️' }].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`p-4 rounded-2xl ${activeTab === tab.id ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400'}`}>
            <span className="text-xl">{tab.icon}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};

export default App;
