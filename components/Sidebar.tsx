
import React from 'react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '🐾' },
    { id: 'health', label: 'Saúde & Vacinas', icon: '💉' },
    { id: 'chat', label: 'Pet Guru IA', icon: '🤖' },
    { id: 'pets', label: 'Meus Pets', icon: '❤️' },
  ];

  return (
    <div className="w-64 bg-white h-screen border-r border-slate-200 flex flex-col fixed left-0 top-0 hidden md:flex">
      <div className="p-6">
        <h1 className="text-2xl font-fredoka font-bold text-indigo-600 flex items-center gap-2">
          <span>PetCare</span>
          <span className="text-orange-400">Guru</span>
        </h1>
      </div>
      
      <nav className="flex-1 px-4 py-4 space-y-2">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === item.id
                ? 'bg-indigo-50 text-indigo-700 font-semibold'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span className="text-xl">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-100">
        <div className="flex items-center gap-3 p-2 bg-slate-50 rounded-xl">
          <div className="w-10 h-10 rounded-full bg-indigo-200 flex items-center justify-center text-indigo-700 font-bold">
            T
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-semibold truncate">Tutor Exemplo</p>
            <p className="text-xs text-slate-500">Premium Member</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
