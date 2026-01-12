
import React, { useState, useMemo } from 'react';
import { 
  LayoutGrid, 
  BookOpen, 
  Search, 
  FileText, 
  Video, 
  Link as LinkIcon, 
  Plus, 
  MessageSquare, 
  X, 
  Send, 
  ChevronRight,
  Stethoscope,
  Activity,
  Brain,
  Baby,
  Dna,
  Heart,
  Syringe,
  Info,
  Loader2,
  ExternalLink,
  Filter,
  SortAsc,
  Calendar,
  ChevronDown,
  RefreshCcw
} from 'lucide-react';
import { MedicalResource, Category, ChatMessage } from './types';
import { summarizeResource, chatWithMedicalAssistant } from './services/geminiService';

// ==========================================
// 1. 医学资料数据集 - 你可以在这里直接添加新资料
// ==========================================
const MEDICAL_DATA: MedicalResource[] = [
  {
    id: '1',
    title: '冠状动脉粥样硬化性心脏病临床路径 (2024版)',
    category: '心血管内科',
    disease: '冠心病',
    type: 'PDF',
    description: '本文档详细介绍了不稳定型心绞痛及心肌梗死的标准化临床处理流程、诊断标准及药物方案。',
    author: '中华医学会',
    date: '2024-03-15',
    size: '4.2 MB',
    tags: ['临床路径', '急救', '心血管']
  },
  {
    id: '2',
    title: '阿尔兹海默症早期生物标志物识别技术',
    category: '神经内科',
    disease: '阿尔兹海默症',
    type: '文档',
    description: '探讨基于血浆磷酸化 Tau 蛋白在痴呆症早期筛查中的临床应用前景。',
    author: '北京协和医院',
    date: '2024-05-20',
    size: '1.2 MB',
    tags: ['阿尔兹海默症', '神经变性', '生物标记物']
  },
  {
    id: '3',
    title: '中国儿童免疫接种标准程序表',
    category: '儿科医学',
    disease: '传染病预防',
    type: '外部链接',
    description: '国家卫健委发布的最新版适龄儿童免疫规划疫苗接种程序及说明。',
    author: '国家卫健委',
    date: '2024-01-10',
    tags: ['免疫接种', '公共卫生', '预防医学']
  },
  {
    id: '4',
    title: '帕金森病深部脑刺激术(DBS)手术演示',
    category: '神经内科',
    disease: '帕金森病',
    type: '视频',
    description: '高清手术演示，展示 DBS 植入术的关键步骤与术中生理参数监测。',
    author: '华山医院神经外科',
    date: '2024-04-02',
    size: '450 MB',
    tags: ['DBS', '手术演示', '帕金森']
  },
  {
    id: '5',
    title: '新型抗高血压药物 SGLT2 抑制剂的临床评估',
    category: '临床药学',
    disease: '高血压',
    type: 'PDF',
    description: '评估 SGLT2 抑制剂在合并心衰的高血压患者中的肾脏保护效应及降压效果。',
    author: '上海交通大学医学院',
    date: '2023-11-20',
    size: '2.5 MB',
    tags: ['SGLT2', '心力衰竭', '药物研究']
  },
  {
    id: '6',
    title: '2型糖尿病患者的运动干预共识',
    category: '全科医学',
    disease: '糖尿病',
    type: '文档',
    description: '针对社区慢病管理的运动处方建议，包括有氧运动与抗阻训练的比例分配。',
    author: '基层医疗协会',
    date: '2024-02-15',
    size: '800 KB',
    tags: ['糖尿病', '慢病管理', '运动处方']
  },
  {
    id: '7',
    title: '罕见病基因测序诊断技术规范',
    category: '遗传与组学',
    disease: '罕见病',
    type: 'PDF',
    description: '关于全外显子测序在临床诊断中的标准操作程序与结果解读指南。',
    author: '遗传学研究中心',
    date: '2024-06-01',
    size: '3.1 MB',
    tags: ['基因测序', '罕见病', '分子诊断']
  }
];

const MOCK_CATEGORIES: Category[] = [
  { id: 'cardiology', name: '心血管内科', icon: 'Heart', count: 12 },
  { id: 'neurology', name: '神经内科', icon: 'Brain', count: 8 },
  { id: 'pediatrics', name: '儿科医学', icon: 'Baby', count: 5 },
  { id: 'genetics', name: '遗传与组学', icon: 'Dna', count: 14 },
  { id: 'pharmacology', name: '临床药学', icon: 'Syringe', count: 22 },
  { id: 'general', name: '全科医学', icon: 'Stethoscope', count: 45 },
];

const SidebarItem: React.FC<{ 
  active: boolean; 
  icon: any; 
  label: string; 
  count?: number; 
  onClick: () => void; 
}> = ({ active, icon: Icon, label, count, onClick }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center justify-between p-3 rounded-xl transition-all duration-200 group ${
      active ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'hover:bg-blue-50 text-slate-600'
    }`}
  >
    <div className="flex items-center gap-3">
      <Icon className={`w-5 h-5 ${active ? 'text-white' : 'text-blue-500 group-hover:text-blue-600'}`} />
      <span className="font-medium text-sm">{label}</span>
    </div>
    {count !== undefined && (
      <span className={`text-[10px] px-2 py-0.5 rounded-full ${active ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
        {count}
      </span>
    )}
  </button>
);

const App: React.FC = () => {
  // 核心过滤状态
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date' | 'title'>('date');

  // UI 交互状态
  const [selectedResource, setSelectedResource] = useState<MedicalResource | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);

  // 执行过滤逻辑
  const filteredResources = useMemo(() => {
    let result = MEDICAL_DATA.filter(res => {
      const matchesCategory = activeCategory === 'all' || res.category === activeCategory;
      const matchesType = typeFilter === 'all' || res.type === typeFilter;
      const q = searchQuery.toLowerCase();
      const matchesSearch = 
        res.title.toLowerCase().includes(q) || 
        res.disease.toLowerCase().includes(q) ||
        res.tags.some(tag => tag.toLowerCase().includes(q));
      
      return matchesCategory && matchesType && matchesSearch;
    });

    if (sortBy === 'date') {
      result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    } else {
      result.sort((a, b) => a.title.localeCompare(b.title));
    }

    return result;
  }, [activeCategory, searchQuery, typeFilter, sortBy]);

  const resetFilters = () => {
    setActiveCategory('all');
    setSearchQuery('');
    setTypeFilter('all');
    setSortBy('date');
  };

  const handleResourceClick = (resource: MedicalResource) => {
    setSelectedResource(resource);
    setSummary(null);
  };

  const handleSummarize = async () => {
    if (!selectedResource) return;
    setIsSummarizing(true);
    const result = await summarizeResource(selectedResource);
    setSummary(result);
    setIsSummarizing(false);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || isChatLoading) return;

    const userMsg: ChatMessage = {
      role: 'user',
      content: inputMessage,
      timestamp: new Date()
    };
    
    setChatMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setIsChatLoading(true);

    const history = chatMessages.map(m => ({
      role: m.role,
      parts: [{ text: m.content }]
    }));

    const response = await chatWithMedicalAssistant(inputMessage, history);
    
    const modelMsg: ChatMessage = {
      role: 'model',
      content: response.text,
      timestamp: new Date(),
      sources: response.sources
    };

    setChatMessages(prev => [...prev, modelMsg]);
    setIsChatLoading(false);
  };

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Heart': return Heart;
      case 'Brain': return Brain;
      case 'Baby': return Baby;
      case 'Dna': return Dna;
      case 'Syringe': return Syringe;
      default: return Stethoscope;
    }
  };

  return (
    <div className="flex h-screen bg-[#F8FAFC]">
      {/* 侧边栏 */}
      <aside className="w-72 bg-white border-r border-slate-200 flex flex-col hidden lg:flex">
        <div className="p-6 border-b border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200">
            <Activity className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">医学资料库</h1>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">MedArchive CN</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <section>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 px-3">快速视图</p>
            <SidebarItem 
              active={activeCategory === 'all'} 
              icon={LayoutGrid} 
              label="全部资源" 
              count={MEDICAL_DATA.length}
              onClick={() => setActiveCategory('all')} 
            />
          </section>

          <section>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 px-3">按分科浏览</p>
            <div className="space-y-1">
              {MOCK_CATEGORIES.map(cat => (
                <SidebarItem 
                  key={cat.id}
                  active={activeCategory === cat.name} 
                  icon={getIcon(cat.icon)} 
                  label={cat.name} 
                  count={MEDICAL_DATA.filter(r => r.category === cat.name).length}
                  onClick={() => setActiveCategory(cat.name)} 
                />
              ))}
            </div>
          </section>
        </div>
      </aside>

      {/* 主内容区 */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* 页眉 - 搜索 */}
        <header className="bg-white border-b border-slate-200 h-20 px-8 flex items-center justify-between shrink-0">
          <div className="relative w-1/2">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="搜索标题、关联疾病、专家或关键词..."
              className="w-full pl-12 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all text-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-4">
             <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all">
                <Plus className="w-4 h-4" />
                新增资料
             </button>
             <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center">
               <Info className="w-5 h-5 text-slate-400" />
             </div>
          </div>
        </header>

        {/* 顶部筛选控制栏 */}
        <div className="bg-white border-b border-slate-100 px-8 py-4 flex items-center justify-between">
           <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-200">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select 
                  className="bg-transparent text-xs font-bold text-slate-600 focus:outline-none"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                >
                  <option value="all">所有格式</option>
                  <option value="PDF">PDF 文档</option>
                  <option value="文档">标准文档</option>
                  <option value="视频">手术/教学视频</option>
                  <option value="外部链接">在线资源</option>
                </select>
              </div>

              <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-200">
                <SortAsc className="w-3.5 h-3.5 text-slate-400" />
                <select 
                  className="bg-transparent text-xs font-bold text-slate-600 focus:outline-none"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                >
                  <option value="date">按更新日期</option>
                  <option value="title">按标题拼音</option>
                </select>
              </div>

              {(searchQuery || typeFilter !== 'all' || activeCategory !== 'all') && (
                <button 
                  onClick={resetFilters}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                >
                  <RefreshCcw className="w-3.5 h-3.5" />
                  重置筛选
                </button>
              )}
           </div>
           <p className="text-xs font-bold text-slate-400 tracking-wider">
             找到 <span className="text-blue-600">{filteredResources.length}</span> 份匹配资源
           </p>
        </div>

        {/* 资源列表区域 */}
        <div className="flex-1 overflow-y-auto p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredResources.map(res => (
              <div 
                key={res.id} 
                className="bg-white border border-slate-200 rounded-2xl p-6 hover:shadow-xl hover:shadow-blue-500/5 hover:-translate-y-1 transition-all cursor-pointer group flex flex-col"
                onClick={() => handleResourceClick(res)}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className={`p-2.5 rounded-xl ${
                    res.type === 'PDF' ? 'bg-red-50 text-red-600' :
                    res.type === '视频' ? 'bg-purple-50 text-purple-600' :
                    res.type === '外部链接' ? 'bg-emerald-50 text-emerald-600' :
                    'bg-blue-50 text-blue-600'
                  }`}>
                    {res.type === 'PDF' ? <FileText className="w-6 h-6" /> :
                     res.type === '视频' ? <Video className="w-6 h-6" /> :
                     res.type === '外部链接' ? <LinkIcon className="w-6 h-6" /> :
                     <BookOpen className="w-6 h-6" />}
                  </div>
                  <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 bg-slate-50 border border-slate-100 px-2 py-1 rounded">
                    {res.type}
                  </span>
                </div>
                <h3 className="font-bold text-slate-800 text-lg group-hover:text-blue-600 transition-colors line-clamp-2 min-h-[3.5rem] leading-tight">
                  {res.title}
                </h3>
                <div className="mt-2 mb-4 flex items-center gap-2 text-blue-600 bg-blue-50 w-fit px-2 py-0.5 rounded text-[10px] font-bold">
                  <Activity className="w-3 h-3" />
                  {res.disease}
                </div>
                <p className="text-slate-500 text-xs mt-1 line-clamp-2 leading-relaxed flex-1">
                  {res.description}
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {res.tags.map(tag => (
                    <span key={tag} className="text-[9px] font-bold text-slate-500 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded uppercase tracking-wider">
                      #{tag}
                    </span>
                  ))}
                </div>
                <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {res.date}
                  </span>
                  <span>{res.size || '--'}</span>
                </div>
              </div>
            ))}
          </div>

          {filteredResources.length === 0 && (
            <div className="flex flex-col items-center justify-center py-32 text-slate-400">
              <Search className="w-16 h-16 opacity-10 mb-4" />
              <p className="text-lg font-bold">未找到符合要求的医学资料</p>
              <button onClick={resetFilters} className="text-blue-500 text-sm mt-4 hover:underline font-bold">显示全部资料</button>
            </div>
          )}
        </div>

        {/* 详情浮窗 */}
        {selectedResource && (
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm z-40 flex justify-end">
            <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl text-slate-800">{selectedResource.title}</h3>
                    <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-0.5">机构：{selectedResource.author}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedResource(null)}
                  className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8">
                <section className="mb-8">
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">内容概述</h4>
                  <p className="text-slate-600 leading-relaxed text-lg font-medium">{selectedResource.description}</p>
                </section>

                <div className="grid grid-cols-3 gap-4 mb-10">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">医学分类</p>
                    <p className="text-slate-800 font-bold text-sm">{selectedResource.category}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">关联病症</p>
                    <p className="text-blue-600 font-bold text-sm">{selectedResource.disease}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">存档时间</p>
                    <p className="text-slate-800 font-bold text-sm">{selectedResource.date}</p>
                  </div>
                </div>

                <section className="mb-8">
                   <div className="flex items-center justify-between mb-4">
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">AI 临床解读 (Gemini)</h4>
                    <button 
                      onClick={handleSummarize}
                      disabled={isSummarizing}
                      className="flex items-center gap-2 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-4 py-2 rounded-full transition-all border border-blue-100 shadow-sm"
                    >
                      {isSummarizing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Brain className="w-3 h-3" />}
                      一键摘要
                    </button>
                  </div>
                  {isSummarizing ? (
                    <div className="bg-slate-50 rounded-2xl p-10 flex flex-col items-center justify-center border border-dashed border-slate-200">
                      <Loader2 className="w-8 h-8 animate-spin mb-4 text-blue-500" />
                      <p className="text-sm font-bold text-slate-400 animate-pulse">正在解析医学文献要点...</p>
                    </div>
                  ) : summary ? (
                    <div className="bg-blue-50/30 border border-blue-100 rounded-2xl p-6 shadow-sm">
                      <div className="whitespace-pre-wrap text-slate-700 leading-relaxed text-sm font-medium">
                        {summary}
                      </div>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center text-slate-400">
                      <Brain className="w-10 h-10 opacity-10 mx-auto mb-4" />
                      <p className="text-sm font-bold">获取 AI 自动生成的临床要点提炼</p>
                    </div>
                  )}
                </section>
              </div>

              <div className="p-6 border-t border-slate-100 bg-slate-50 flex items-center gap-4">
                <button className="flex-1 bg-slate-900 hover:bg-black text-white font-bold py-4 rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 text-sm uppercase tracking-widest">
                  <ExternalLink className="w-4 h-4" />
                  查看原始文档
                </button>
                <button className="p-4 bg-white border border-slate-200 hover:border-blue-400 rounded-2xl text-slate-600 transition-all group shadow-sm">
                  <Plus className="w-6 h-6 group-hover:text-blue-500" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 悬浮助手 */}
        <button 
          onClick={() => setIsChatOpen(!isChatOpen)}
          className={`fixed bottom-8 right-8 w-16 h-16 rounded-2xl flex items-center justify-center shadow-2xl transition-all duration-300 z-50 ${
            isChatOpen ? 'bg-slate-800 rotate-90' : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          {isChatOpen ? <X className="text-white w-8 h-8" /> : <MessageSquare className="text-white w-8 h-8" />}
        </button>

        {/* AI 抽屉 */}
        <div className={`fixed inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl z-40 transition-transform duration-500 transform ${
          isChatOpen ? 'translate-x-0' : 'translate-x-full'
        } border-l border-slate-200`}>
          <div className="h-full flex flex-col">
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-blue-600 p-2 rounded-lg"><Stethoscope className="w-6 h-6" /></div>
                <div>
                  <h3 className="font-bold text-lg">AI 临床顾问</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">实时医学检索模式</p>
                </div>
              </div>
              <button onClick={() => setIsChatOpen(false)} className="text-slate-400 hover:text-white"><ChevronRight className="w-6 h-6" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50">
              {chatMessages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center px-6">
                  <Brain className="text-blue-200 w-16 h-16 mb-4" />
                  <h4 className="font-bold text-slate-800 text-lg mb-2">您可以询问我...</h4>
                  <div className="space-y-2 w-full">
                    <button onClick={() => setInputMessage("糖尿病的最新一线治疗方案")} className="w-full p-3 text-xs bg-white border border-slate-200 rounded-xl hover:border-blue-400 text-slate-600 font-bold transition-all">“糖尿病的最新一线治疗方案”</button>
                    <button onClick={() => setInputMessage("解释什么是深部脑刺激术(DBS)")} className="w-full p-3 text-xs bg-white border border-slate-200 rounded-xl hover:border-blue-400 text-slate-600 font-bold transition-all">“解释什么是深部脑刺激术(DBS)”</button>
                  </div>
                </div>
              )}

              {chatMessages.map((msg, idx) => (
                <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[90%] rounded-2xl p-4 text-sm leading-relaxed ${
                    msg.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none shadow-lg' : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none font-medium'
                  }`}>
                    {msg.content}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">检索参考</p>
                        {msg.sources.map((s, si) => (
                          <a key={si} href={s.uri} target="_blank" className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border border-slate-100 group">
                            <span className="text-[10px] text-slate-600 font-bold truncate">{s.title}</span>
                            <ExternalLink className="w-3 h-3 text-slate-300 group-hover:text-blue-500" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {isChatLoading && <Loader2 className="w-6 h-6 animate-spin text-blue-500 mx-auto" />}
            </div>

            <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-slate-200">
              <div className="relative">
                <input 
                  type="text" 
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="请输入医学研究或临床问题..."
                  className="w-full pl-4 pr-12 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-sm font-medium"
                />
                <button type="submit" disabled={!inputMessage.trim() || isChatLoading} className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-blue-600 text-white rounded-xl flex items-center justify-center shadow-lg"><Send className="w-4 h-4" /></button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
