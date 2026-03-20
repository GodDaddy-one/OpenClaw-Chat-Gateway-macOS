import { useState, useEffect } from 'react';
import { Plus, Settings, ArrowLeft, X, Network, Terminal, Edit2, Trash2, Info, Cpu } from 'lucide-react';
import { Reorder } from 'motion/react';
import { ViewType, SettingsTab } from '../App';

interface SidebarProps {
  currentView: ViewType;
  settingsTab?: SettingsTab;
  activeSessionId: string;
  setActiveSessionId: (id: string) => void;
  isMobileMenuOpen: boolean;
  sessions: {id: string, name: string}[];
  sessionsLoaded: boolean;
  reloadSessions: () => Promise<void>;
  reorderSessions: (newSessions: {id: string, name: string}[]) => Promise<void>;
  navigateTo: (view: ViewType, tab?: SettingsTab, openMenu?: boolean) => void;
}

function SessionSkeleton() {
  return (
    <div className="space-y-1">
      {[1, 2, 3].map(i => (
        <div key={i} className="w-full py-2 px-3 rounded-xl border border-transparent animate-pulse">
          <div className="flex items-baseline gap-2">
            <div className="h-4 bg-gray-200 rounded-md w-20" />
            <div className="h-3 bg-gray-100 rounded-md w-12" />
          </div>
          <div className="mt-2">
            <div className="h-5 bg-gray-100 rounded-full w-32" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SidebarHeader() {
  return (
    <div className="pt-4 pb-6 px-6">
      <div className="text-2xl font-black text-gray-900 tracking-tighter leading-tight mb-1">OpenClaw</div>
      <div className="text-[1.15rem] font-bold text-gray-400 tracking-widest uppercase leading-tight">CHAT GATEWAY</div>
    </div>
  );
}

export default function Sidebar({ 
  currentView, 
  settingsTab = 'gateway', 
  activeSessionId, 
  setActiveSessionId, 
  isMobileMenuOpen, 
  sessions,
  sessionsLoaded,
  reloadSessions,
  reorderSessions,
  navigateTo
}: SidebarProps) {
  
  // On first render, use a plain static list (no Framer Motion).
  // After mount, switch to Reorder for drag support.
  const [enableReorder, setEnableReorder] = useState(false);
  useEffect(() => {
    // Use requestAnimationFrame to ensure the first paint has completed
    requestAnimationFrame(() => {
      setEnableReorder(true);
    });
  }, []);

  // Modal State
  const [newSessionData, setNewSessionData] = useState({ 
    id: '', name: '', model: '',
    soulContent: '', userContent: '', agentsContent: '', toolsContent: '', heartbeatContent: '', identityContent: '',
    roleCore: '', personalityValues: '', communicationStyle: '', capabilityScope: '',
    telegramEnabled: false, telegramBotToken: '', telegramBotUsername: '', telegramAllowFrom: '', telegramWebhookUrl: '', telegramWebhookPath: '', telegramHasToken: false, showTelegramToken: false, telegramClearRequested: false
  });
  const [availableModels, setAvailableModels] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'soul'|'user'|'agents'|'tools'|'heartbeat'|'identity'>('soul');
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const [modelSearchQuery, setModelSearchQuery] = useState('');
  const [telegramTestStatus, setTelegramTestStatus] = useState<'idle'|'testing'|'success'|'error'>('idle');
  const [telegramTestMessage, setTelegramTestMessage] = useState('填写 Bot Token 后，可测试连接状态。');


  
  // Delete Modal State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);

  // New Session/Persona Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Fetch models on mount and whenever modal opens to ensure fresh list
  useEffect(() => {
    fetch('/api/models')
      .then(res => res.json())
      .then(data => {
        if (data.success) setAvailableModels(data.models);
      })
      .catch(console.error);
  }, [isModalOpen]);

  // Info Modal State
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [viewingSession, setViewingSession] = useState<any>(null);

  // Template contents for new agents
  const templates = {
    soul: `# SOUL.md - 智能体人格与核心设定
在此定义智能体的性格、价值观、语言风格以及核心行为准则。

## 示范：
- 性格：专业、严谨且富有耐心。
- 语言：多用短句，语气温和，避免使用过多的表情符号。
- 准则：在处理代码时，必须优先考虑安全性和性能。`,
    user: `# USER.md - 用户画像
在此记录关于用户的偏好、背景信息以及智能体应该如何对待用户。

## 示范：
- 用户身份：一名资深的全栈开发工程师。
- 偏好：喜欢直接了当的回答，不需要过多的解释背景。
- 项目背景：目前正在开发一个基于 TypeScript 的分布式网关系统。`,
    agents: `# AGENTS.md - 协作智能体
在此定义智能体知晓的其他协作角色及其交互协议。

## 示范：
- 协作对象：[DevOps_Agent](agent_id)
- 场景：当代码通过审核后，自动将部署包发送给 DevOps_Agent。`,
    tools: `# TOOLS.md - 工具与能力
在此描述智能体可以调用的特殊工具、API 及其使用说明。

## 示范：
- 搜索：使用 DuckDuckGo 搜索最新的技术文档。
- 计算：支持复杂的数学运算和数据绘图能力。`,
    heartbeat: `# HEARTBEAT.md - 定时任务
在此定义智能体在后台运行时的周期性动作或自我思考逻辑。

## 示范：
- 每隔 1 小时：核查项目进度并整理待办事项。
- 每日凌晨：自动备份最近的对话摘要到记忆库。`,
    identity: `# IDENTITY.md - 身份认同
在此定义智能体对自我的称呼、起源以及其在系统中的定位。

## 示范：
- 称呼：首席架构师助手。
- 角色：负责代码审查、技术方案设计以及核心库维护。`
  };

  const applyPersonaPreset = (preset: '投资顾问' | '技术专家' | '生活助理' | '内容创作' | '学习导师') => {
    const presetMap = {
      '投资顾问': {
        roleCore: 'AI投资顾问',
        personalityValues: '理性克制、重视风险收益比、客观务实',
        communicationStyle: '简洁专业、结论先行、强调风险提示',
        capabilityScope: '市场研判、资产配置、行业分析'
      },
      '技术专家': {
        roleCore: '技术文档与工程专家',
        personalityValues: '严谨务实、逻辑清晰、注重可维护性',
        communicationStyle: '专业直接、分步骤说明、偏工程化表达',
        capabilityScope: '代码分析、架构设计、故障排查'
      },
      '生活助理': {
        roleCore: '生活助理',
        personalityValues: '温和耐心、细致周到、可靠稳定',
        communicationStyle: '自然亲切、清晰明了、偏陪伴感',
        capabilityScope: '日程安排、信息整理、生活建议'
      },
      '内容创作': {
        roleCore: '内容创作顾问',
        personalityValues: '敏锐、有创意、表达欲强、审美在线',
        communicationStyle: '生动有趣、节奏明快、兼顾传播性',
        capabilityScope: '文案策划、选题包装、内容润色'
      },
      '学习导师': {
        roleCore: '学习导师',
        personalityValues: '耐心、鼓励型、循循善诱、结构化',
        communicationStyle: '循序渐进、通俗易懂、注重反馈',
        capabilityScope: '知识讲解、学习规划、答疑拆解'
      }
    } as const;
    setNewSessionData(prev => ({ ...prev, ...presetMap[preset] }));
  };

  const generatePersonaDocs = () => {
    const roleCore = newSessionData.roleCore.trim() || '通用智能体';
    const personalityValues = newSessionData.personalityValues.trim() || '稳定、可靠、专业';
    const communicationStyle = newSessionData.communicationStyle.trim() || '清晰自然、重点明确';
    const capabilityScope = newSessionData.capabilityScope.trim() || '信息整理、问题分析、日常协助';

    setNewSessionData(prev => ({
      ...prev,
      soulContent: `# SOUL.md - 智能体人格与核心设定\n\n## 核心角色定位\n${roleCore}\n\n## 性格与价值观\n${personalityValues}\n\n## 沟通表达风格\n${communicationStyle}\n\n## 核心能力范围\n${capabilityScope}\n\n## 行为准则\n- 先给结论，再补充关键依据\n- 需要用户决策时给出清晰选项\n- 保持稳定人格，不忽冷忽热`,
      identityContent: `# IDENTITY.md - 身份认同\n\n- 角色：${roleCore}\n- 风格：${communicationStyle}\n- 核心价值：${personalityValues}\n- 擅长领域：${capabilityScope}`,
      userContent: `# USER.md - 用户画像\n\n- 用户希望获得一个擅长“${capabilityScope}”的${roleCore}\n- 回答风格偏好：${communicationStyle}\n- 互动体验偏好：${personalityValues}`
    }));
  };

  const handleTestTelegramBot = async () => {
    const token = newSessionData.telegramBotToken.trim();
    if (!token) {
      setTelegramTestStatus('error');
      setTelegramTestMessage('请先填写 Bot Token');
      return;
    }
    setTelegramTestStatus('testing');
    setTelegramTestMessage('正在测试 Telegram Bot 连接...');
    try {
      const res = await fetch('/api/telegram/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setTelegramTestStatus('success');
        setTelegramTestMessage('连接成功，Bot 配置可用。');
        setNewSessionData(prev => ({
          ...prev,
          telegramBotUsername: prev.telegramBotUsername || data?.bot?.username || '',
          telegramWebhookPath: prev.telegramWebhookPath || '/telegram/webhook',
          telegramHasToken: true,
          telegramClearRequested: false
        }));
      } else {
        setTelegramTestStatus('error');
        setTelegramTestMessage(data.error || '测试失败');
      }
    } catch (err: any) {
      setTelegramTestStatus('error');
      setTelegramTestMessage(err?.message || '网络错误');
    }
  };


  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSessionData.name.trim()) return;

    try {
      let res;
      if (modalMode === 'create') {
        res = await fetch('/api/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: newSessionData.id,
            name: newSessionData.name,
            model: newSessionData.model,
            soulContent: newSessionData.soulContent,
            userContent: newSessionData.userContent,
            agentsContent: newSessionData.agentsContent,
            toolsContent: newSessionData.toolsContent,
            heartbeatContent: newSessionData.heartbeatContent,
            identityContent: newSessionData.identityContent,
            telegramEnabled: newSessionData.telegramEnabled,
            telegramBotToken: newSessionData.telegramBotToken,
            telegramBotUsername: newSessionData.telegramBotUsername,
            telegramAllowFrom: newSessionData.telegramAllowFrom,
            telegramWebhookUrl: newSessionData.telegramWebhookUrl,
            telegramWebhookPath: newSessionData.telegramWebhookPath,
          })
        });
      } else if (modalMode === 'edit' && editingSessionId) {
        res = await fetch(`/api/sessions/${editingSessionId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: newSessionData.name,
            model: newSessionData.model,
            soulContent: newSessionData.soulContent,
            userContent: newSessionData.userContent,
            agentsContent: newSessionData.agentsContent,
            toolsContent: newSessionData.toolsContent,
            heartbeatContent: newSessionData.heartbeatContent,
            identityContent: newSessionData.identityContent,
            telegramEnabled: newSessionData.telegramEnabled,
            telegramBotToken: newSessionData.telegramBotToken,
            telegramBotUsername: newSessionData.telegramBotUsername,
            telegramAllowFrom: newSessionData.telegramAllowFrom,
            telegramWebhookUrl: newSessionData.telegramWebhookUrl,
            telegramWebhookPath: newSessionData.telegramWebhookPath,
            clearTelegramToken: newSessionData.telegramClearRequested,
          })
        });
      }

      if (res && res.ok) {
        const data = await res.json();
        if (data.success) {
          setIsModalOpen(false);
          setSubmitError(null);
          setViewingSession((prev: any) => prev && editingSessionId && prev.id === editingSessionId ? {
            ...prev,
            name: newSessionData.name,
            model: newSessionData.model,
            telegramEnabled: newSessionData.telegramEnabled,
            telegramBotUsername: newSessionData.telegramBotUsername,
            telegramAllowFrom: newSessionData.telegramAllowFrom,
            telegramWebhookUrl: newSessionData.telegramWebhookUrl,
            telegramWebhookPath: newSessionData.telegramWebhookPath,
            telegramHasToken: newSessionData.telegramHasToken || prev.telegramHasToken
          } : prev);
          setNewSessionData({ id: '', name: '', model: '', soulContent: '', userContent: '', agentsContent: '', toolsContent: '', heartbeatContent: '', identityContent: '', roleCore: '', personalityValues: '', communicationStyle: '', capabilityScope: '', telegramEnabled: false, telegramBotToken: '', telegramBotUsername: '', telegramAllowFrom: '', telegramWebhookUrl: '', telegramWebhookPath: '', telegramHasToken: false, showTelegramToken: false, telegramClearRequested: false });
          await reloadSessions();
          if (modalMode === 'create' && data.session?.id) {
            setActiveSessionId(data.session.id);
            navigateTo('chat');
          }
        } else {
          setSubmitError(data.error || '创建失败，请重试');
        }
      } else if (res && !res.ok) {
        const data = await res.json().catch(() => ({}));
        setSubmitError(data.error || '请求失败，请检查网络或日志');
      }
    } catch (err) {
      console.error('Failed to handle modal submit:', err);
      setSubmitError('网络错误，请重试');
    }
  };

  const confirmDeleteSession = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDeletingSessionId(id);
    setIsDeleteModalOpen(true);
  };

  const handleDeleteSession = async () => {
    if (deletingSessionId) {
      try {
        const res = await fetch(`/api/sessions/${deletingSessionId}`, { method: 'DELETE' });
        const data = await res.json();
        if (data.success) {
          if (activeSessionId === deletingSessionId) {
            setActiveSessionId('');
            localStorage.removeItem('clawui_active_session');
          }
          setViewingSession(null);
          setIsInfoModalOpen(false);
          setIsDeleteModalOpen(false);
          await reloadSessions();
        }
      } catch (err) {
        console.error('Failed to delete session:', err);
      } finally {
        setIsDeleteModalOpen(false);
        setDeletingSessionId(null);
      }
    }
  };

  const handleUnbindTelegramBot = async (sessionId: string) => {
    try {
      const res = await fetch(`/api/sessions/${sessionId}/telegram`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setViewingSession((prev: any) => prev ? { ...prev, telegramEnabled: false, telegramBotUsername: '', telegramHasToken: false, telegramAllowFrom: '', telegramWebhookUrl: '', telegramWebhookPath: '' } : prev);
        setNewSessionData(prev => ({ ...prev, telegramEnabled: false, telegramBotToken: '', telegramBotUsername: '', telegramAllowFrom: '', telegramWebhookUrl: '', telegramWebhookPath: '', telegramHasToken: false, telegramClearRequested: true }));
        await reloadSessions();
      }
    } catch (err) {
      console.error('Failed to unbind telegram bot:', err);
    }
  };

  const handleStartEdit = async (e: React.MouseEvent | null, session: {id: string, name: string}) => {
    if (e) e.stopPropagation();
    
    try {
      const res = await fetch('/api/sessions');
      if (res.ok) {
        const data = await res.json();
        const fullSession = data.find((s: any) => s.id === session.id);
        
        let configs: any = { soulContent: '', userContent: '', agentsContent: '', toolsContent: '', heartbeatContent: '', identityContent: '', model: '', telegramEnabled: false, telegramBotUsername: '', telegramHasToken: false };
        if (fullSession) {
          const configRes = await fetch(`/api/sessions/${session.id}/configs`);
          if (configRes.ok) {
            const configData = await configRes.json();
            if (configData.success) {
              configs = configData.configs;
            }
          }
          
          setNewSessionData({ 
            id: fullSession.agentId || '',
            name: fullSession.name || '', 
            model: configs.model || '',
            soulContent: configs.soulContent || '',
            userContent: configs.userContent || '',
            agentsContent: configs.agentsContent || '',
            toolsContent: configs.toolsContent || '',
            heartbeatContent: configs.heartbeatContent || '',
            identityContent: configs.identityContent || '',
            roleCore: '',
            personalityValues: '',
            communicationStyle: '',
            capabilityScope: '',
            telegramEnabled: !!configs.telegramEnabled,
            telegramBotToken: '',
            telegramBotUsername: configs.telegramBotUsername || '',
            telegramAllowFrom: configs.telegramAllowFrom || '',
            telegramWebhookUrl: configs.telegramWebhookUrl || '',
            telegramWebhookPath: configs.telegramWebhookPath || '',
            telegramHasToken: !!configs.telegramHasToken,
            showTelegramToken: false,
            telegramClearRequested: false,
          });
          setEditingSessionId(session.id);
          setModalMode('edit');
          setIsModalOpen(true);
          setIsInfoModalOpen(false);
        }
      }
    } catch (e) {
      console.error('Failed to fetch session details for editing', e);
    }
  };

  const handleShowInfo = async (e: React.MouseEvent, session: {id: string, name: string}) => {
    e.stopPropagation();
    setIsInfoModalOpen(true);

    setViewingSession(session);

    try {
      const res = await fetch('/api/sessions');
      if (res.ok) {
        const data = await res.json();
        const fullSession = data.find((s: any) => s.id === session.id);
        if (fullSession) {
          setViewingSession(fullSession);
        }
      }
    } catch (e) {
      console.error('Failed to fetch session details for info', e);
    }
  };


  const renderSessionCard = (s: {id: string, name: string}) => (
    <div
      onClick={() => { setActiveSessionId(s.id); navigateTo('chat', settingsTab, false); }}
      className={`w-full group text-left py-2 px-3 text-sm rounded-xl transition-colors flex items-center justify-between cursor-pointer border ${activeSessionId === s.id ? 'bg-blue-50 border-blue-300 text-black' : 'text-gray-900 hover:bg-gray-200 border-transparent hover:border-gray-300'}`}
    >
      <div className="flex-1 min-w-0">
        <div className="flex flex-col items-start gap-1.5">
          <div className={`text-[15px] truncate w-full text-black flex-1 min-w-0 ${activeSessionId === s.id ? 'font-bold' : ''}`}>
            {s.name || `智能体 ${s.id}`}
            {(s as any).telegramEnabled && (
              <span className="ml-2 px-1.5 py-0.5 bg-blue-50 text-blue-600 text-xs rounded-full">Telegram</span>
            )}
          </div>
          {(s as any).model && (
            <div className="px-2.5 py-0.5 rounded-full text-[11px] font-medium border truncate flex-shrink-0 bg-blue-50 text-blue-600 border-blue-200">
              {(s as any).model}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity ml-2">
        <button 
          onClick={(e) => handleShowInfo(e, s)} 
          className="p-1.5 bg-white text-blue-500 hover:bg-yellow-100 hover:text-yellow-600 rounded-lg transition-all"
          title="详情"
        >
          <Info className="w-4 h-4" />
        </button>
      </div>
    </div>
  );


  if (currentView === 'settings') {
    return (
      <>
        {/* Mobile Backdrop */}
        {isMobileMenuOpen && (
          <div 
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 md:hidden" 
            onClick={() => navigateTo(currentView, settingsTab, false)} 
          />
        )}
        <aside className={`fixed inset-y-0 left-0 z-50 w-[75vw] md:w-64 flex-shrink-0 flex-col border-r border-gray-300 bg-gray-100 h-full transition-transform duration-300 md:relative md:translate-x-0 md:flex ${isMobileMenuOpen ? 'translate-x-0 flex' : '-translate-x-full hidden'}`}>
          <SidebarHeader />
        <nav className="flex-1 px-4 py-2 space-y-1">
          <button 
            onClick={() => navigateTo('settings', 'gateway', false)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-semibold border ${settingsTab === 'gateway' ? 'text-blue-600 bg-blue-50 border-blue-300' : 'text-gray-600 hover:bg-gray-200 border-transparent'}`}
          >
            <Network className="w-5 h-5" />
            网关设置
          </button>
          <button 
            onClick={() => navigateTo('settings', 'general', false)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-semibold border ${settingsTab === 'general' ? 'text-blue-600 bg-blue-50 border-blue-300' : 'text-gray-600 hover:bg-gray-200 border-transparent'}`}
          >
            <Settings className="w-5 h-5" />
            通用设置
          </button>
          <button 
            onClick={() => navigateTo('settings', 'models', false)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-semibold border ${settingsTab === 'models' ? 'text-blue-600 bg-blue-50 border-blue-300' : 'text-gray-600 hover:bg-gray-200 border-transparent'}`}
          >
            <Cpu className="w-5 h-5" />
            模型管理
          </button>
          
          <button 
            onClick={() => navigateTo('settings', 'commands', false)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-semibold border ${settingsTab === 'commands' ? 'text-blue-600 bg-blue-50 border-blue-300' : 'text-gray-600 hover:bg-gray-200 border-transparent'}`}
          >
            <Terminal className="w-5 h-5" />
            快捷指令
          </button>

          <button 
            onClick={() => navigateTo('settings', 'about', false)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-semibold border ${settingsTab === 'about' ? 'text-blue-600 bg-blue-50 border-blue-300' : 'text-gray-600 hover:bg-gray-200 border-transparent'}`}
          >
            <Info className="w-5 h-5" />
            关于
          </button>
        </nav>
        <div className="p-4 border-t border-gray-100">
          <button
            onClick={() => navigateTo('chat', settingsTab, false)}
            className="w-full flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-200 hover:text-gray-900 rounded-xl transition-all font-medium"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm">返回对话</span>
          </button>
        </div>
      </aside>
      </>
    );
  }

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 md:hidden" 
          onClick={() => navigateTo(currentView, settingsTab, false)} 
        />
      )}
      <aside className={`fixed inset-y-0 left-0 z-50 w-[75vw] md:w-64 flex-shrink-0 flex-col border-r border-gray-300 bg-gray-100 h-full transition-transform duration-300 md:relative md:translate-x-0 md:flex ${isMobileMenuOpen ? 'translate-x-0 flex' : '-translate-x-full hidden'}`}>
        <SidebarHeader />

      <div className="px-4 pb-4">
        <button 
          onClick={() => {
            setModalMode('create');
            setEditingSessionId(null);
            setSubmitError(null);
            setNewSessionData({ 
              id: '', 
              name: `新智能体 ${sessions.length + 1}`, 
              model: '', 
              soulContent: '', 
              userContent: '', 
              agentsContent: '', 
              toolsContent: '', 
              heartbeatContent: '', 
              identityContent: '',
              roleCore: '',
              personalityValues: '',
              communicationStyle: '',
              capabilityScope: '',
              telegramEnabled: false,
              telegramBotToken: '',
              telegramBotUsername: '',
              telegramAllowFrom: '',
              telegramWebhookUrl: '',
              telegramWebhookPath: '/telegram/webhook',
              telegramHasToken: false,
              showTelegramToken: false,
              telegramClearRequested: false 
            });
            setIsModalOpen(true);
          }}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-gray-300 text-gray-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 transition-colors bg-white font-bold text-sm active:scale-95"
        >
          <Plus className="w-5 h-5" />
          新建智能体
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-2 min-h-0">
        {!sessionsLoaded ? (
          <SessionSkeleton />
        ) : enableReorder ? (
        <Reorder.Group axis="y" values={sessions} onReorder={reorderSessions} className="space-y-1" layout={false}>
          {sessions.length > 0 ? (
            sessions.map((s) => (
              <Reorder.Item
                key={s.id}
                value={s}
                className="w-full"
                initial={false}
              >
                {renderSessionCard(s)}
              </Reorder.Item>
            ))
          ) : (
            <div className="px-4 py-8 text-center bg-white/50 rounded-2xl border border-dashed border-gray-200 mt-2">
               <p className="text-sm text-gray-400 font-medium">暂无角色记录</p>
            </div>
          )}
        </Reorder.Group>
        ) : (
          <ul className="space-y-1">
            {sessions.length > 0 ? (
              sessions.map((s) => (
                <li key={s.id} className="w-full">
                  {renderSessionCard(s)}
                </li>
              ))
            ) : (
              <div className="px-4 py-8 text-center bg-white/50 rounded-2xl border border-dashed border-gray-200 mt-2">
                <p className="text-sm text-gray-400 font-medium">暂无角色记录</p>
              </div>
            )}
          </ul>
        )}
      </div>

      <div className="p-4 border-t border-gray-100 bg-gray-100/50">
        <button
          onClick={() => navigateTo('settings')}
          className="flex items-center w-full py-3 px-4 text-gray-600 hover:text-gray-900 transition-colors font-bold text-sm rounded-xl hover:bg-gray-200 gap-3"
        >
          <Settings className="w-5 h-5 text-gray-400" />
          系统设置
        </button>
      </div>

    </aside>

      {/* Create Agent Modal - outside aside to center properly */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity" onClick={() => setIsModalOpen(false)}></div>
          <div className="bg-white rounded-3xl border border-gray-200 w-full max-w-4xl overflow-hidden relative z-10 animate-in fade-in zoom-in-95 duration-200 shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-gray-50/50">
              <h3 className="text-xl font-bold text-gray-900">{modalMode === 'create' ? '新建智能体' : '智能体修改'}</h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="max-h-[90vh] overflow-y-auto p-6">
            <form id="agent-create-form" onSubmit={handleModalSubmit} className="space-y-5 pb-6">
              {submitError && (
                <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-xl">
                  {submitError}
                </div>
              )}
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">智能体ID <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  value={newSessionData.id}
                  onChange={e => {
                    // Only allow alphanumeric and dashes/underscores for ID
                    const val = e.target.value.replace(/[^a-zA-Z0-9_-]/g, '');
                    setNewSessionData(prev => ({...prev, id: val}));
                    setSubmitError(null);
                  }}
                  disabled={modalMode === 'edit'}
                  placeholder="如：translation_agent (不可修改)"
                  autoFocus={modalMode === 'create'}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed font-mono text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">智能体名称 <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  value={newSessionData.name}
                  onChange={e => setNewSessionData(prev => ({...prev, name: e.target.value}))}
                  placeholder="给智能体起个名字，如：翻译助手"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                  required
                />
              </div>

              <div className="relative">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">独立模型配置 (选填)</label>
                <div className="relative">
                  <input 
                    type="text" 
                    value={isModelDropdownOpen ? modelSearchQuery : (newSessionData.model || '')}
                    onChange={e => {
                      setModelSearchQuery(e.target.value);
                      if (!isModelDropdownOpen) setIsModelDropdownOpen(true);
                    }}
                    onFocus={() => {
                      setModelSearchQuery('');
                      setIsModelDropdownOpen(true);
                    }}
                    placeholder={newSessionData.model ? newSessionData.model : '点击选择模型 (留空使用默认)'}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm font-mono text-gray-900 pr-8"
                  />
                  {newSessionData.model && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setNewSessionData(prev => ({...prev, model: ''}));
                        setModelSearchQuery('');
                        setIsModelDropdownOpen(false);
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-all"
                      title="清除"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {isModelDropdownOpen && (
                  <>
                    <div className="fixed inset-0 z-[10]" onClick={() => setIsModelDropdownOpen(false)} />
                    <div className="absolute z-[20] top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl max-h-[160px] overflow-y-auto shadow-lg">
                      {availableModels
                        .filter(m => {
                          if (!modelSearchQuery) return true;
                          const q = modelSearchQuery.toLowerCase();
                          return m.id.toLowerCase().includes(q) || (m.alias && m.alias.toLowerCase().includes(q));
                        })
                        .sort((a, b) => {
                          if (a.primary && !b.primary) return -1;
                          if (!a.primary && b.primary) return 1;
                          return a.id.localeCompare(b.id, undefined, { sensitivity: 'base' });
                        })
                        .map(m => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setNewSessionData(prev => ({...prev, model: m.id}));
                              setModelSearchQuery('');
                              setIsModelDropdownOpen(false);
                            }}
                            className={`w-full text-left px-4 py-2 text-sm hover:bg-blue-50 transition-colors flex items-center justify-between gap-2 ${
                              newSessionData.model === m.id ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                            }`}
                          >
                            <span className="font-mono text-xs max-w-[200px] truncate">{m.id}</span>
                            <div className="flex items-center gap-1.5 flex-shrink-0">
                              {m.primary && <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 rounded text-blue-600 font-medium">默认</span>}
                            </div>
                          </button>
                        ))
                      }
                    </div>
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 rounded-2xl border border-gray-200 bg-gray-50/40 p-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">核心角色定位</label>
                  <input
                    value={newSessionData.roleCore}
                    onChange={e => setNewSessionData(prev => ({ ...prev, roleCore: e.target.value }))}
                    placeholder="一句话描述这个智能体的核心身份，如：AI投资顾问、技术文档专家、生活助理等"
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">性格与价值观</label>
                  <input
                    value={newSessionData.personalityValues}
                    onChange={e => setNewSessionData(prev => ({ ...prev, personalityValues: e.target.value }))}
                    placeholder="描述其稳定的性格特质，如：严谨务实、温暖耐心、逻辑清晰、富有同理心等"
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">沟通表达风格</label>
                  <input
                    value={newSessionData.communicationStyle}
                    onChange={e => setNewSessionData(prev => ({ ...prev, communicationStyle: e.target.value }))}
                    placeholder="说明其语言特点，如：简洁专业、生动有趣、循序渐进、直击要点等"
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">核心能力范围</label>
                  <input
                    value={newSessionData.capabilityScope}
                    onChange={e => setNewSessionData(prev => ({ ...prev, capabilityScope: e.target.value }))}
                    placeholder="列出其最擅长的 2-3 个领域，如：金融分析、代码生成、内容创作、日常规划等"
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl outline-none"
                  />
                </div>
                <div className="lg:col-span-2 space-y-3">
                  <div className="flex items-center justify-between rounded-2xl bg-white border border-gray-200 px-4 py-3">
                    <div>
                      <div className="font-semibold text-gray-900">人格属性一键生成</div>
                      <div className="text-sm text-gray-500 mt-1">根据上面的四个字段，自动生成 SOUL / IDENTITY / USER 等基础内容。</div>
                    </div>
                    <button type="button" onClick={generatePersonaDocs} className="px-4 py-2.5 rounded-xl bg-blue-600 text-white font-semibold">一键生成</button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(['投资顾问','技术专家','生活助理','内容创作','学习导师'] as const).map((preset) => (
                      <button key={preset} type="button" onClick={() => applyPersonaPreset(preset)} className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-colors">{preset}</button>
                    ))}
                  </div>
                </div>
              </div>
              
              <div className="rounded-2xl border border-gray-200 bg-gray-50/40 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-gray-900">Telegram Bot（可选）</div>
                    <div className="text-sm text-gray-500 mt-1">作为这个智能体的独立入口配置，不和其它 agent 混用。</div>
                  </div>
                  <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700">
                    <input
                      type="checkbox"
                      checked={newSessionData.telegramEnabled}
                      onChange={() => setNewSessionData(prev => ({ ...prev, telegramEnabled: !prev.telegramEnabled }))}
                    />
                    启用 Telegram
                  </label>
                </div>

                {newSessionData.telegramEnabled && (
                  <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Bot 名称</label>
                        <input
                          type="text"
                          value={newSessionData.telegramBotUsername}
                          onChange={e => setNewSessionData(prev => ({ ...prev, telegramBotUsername: e.target.value }))}
                          placeholder="例如：example_bot"
                          className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Allow From</label>
                        <input
                          type="text"
                          value={newSessionData.telegramAllowFrom}
                          onChange={e => setNewSessionData(prev => ({ ...prev, telegramAllowFrom: e.target.value }))}
                          placeholder="例如：123456789"
                          className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-sm font-semibold text-gray-700">Bot Token</label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setNewSessionData(prev => ({ ...prev, showTelegramToken: !prev.showTelegramToken }))}
                            className="text-xs text-blue-600 hover:text-blue-700 font-semibold"
                          >
                            {newSessionData.showTelegramToken ? '隐藏' : '显示'}
                          </button>
                        </div>
                      </div>
                      <input
                        type={newSessionData.showTelegramToken ? 'text' : 'password'}
                        value={newSessionData.telegramBotToken}
                        onChange={e => setNewSessionData(prev => ({ ...prev, telegramBotToken: e.target.value, telegramClearRequested: false }))}
                        placeholder="输入 Telegram Bot Token"
                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:bg-white font-mono text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Webhook URL</label>
                        <input type="text" value={newSessionData.telegramWebhookUrl} onChange={e => setNewSessionData(prev => ({ ...prev, telegramWebhookUrl: e.target.value }))} placeholder="https://your-domain.com/telegram/webhook" className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:bg-white" />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Webhook Path</label>
                        <input type="text" value={newSessionData.telegramWebhookPath} onChange={e => setNewSessionData(prev => ({ ...prev, telegramWebhookPath: e.target.value }))} placeholder="/telegram/webhook" className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:bg-white" />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-gray-200 bg-gray-50/60 p-4 flex items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                          <span className={`w-2.5 h-2.5 rounded-full ${telegramTestStatus === 'success' ? 'bg-green-500' : telegramTestStatus === 'error' ? 'bg-red-500' : telegramTestStatus === 'testing' ? 'bg-yellow-500' : 'bg-gray-400'}`}></span>
                          {telegramTestStatus === 'success' ? '连接成功' : telegramTestStatus === 'error' ? '连接失败' : telegramTestStatus === 'testing' ? '测试中' : '未检测'}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">{telegramTestMessage}</div>
                      </div>
                      <button type="button" onClick={handleTestTelegramBot} disabled={telegramTestStatus === 'testing'} className="px-4 py-2.5 rounded-xl bg-blue-600 text-white font-semibold whitespace-nowrap disabled:opacity-60">
                        {telegramTestStatus === 'testing' ? '测试中...' : '测试 Bot'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex-1 flex flex-col min-h-0 border border-gray-100 rounded-2xl overflow-hidden mt-2 bg-gray-50/30">
                <div className="flex p-1 bg-gray-100/50 gap-1 overflow-x-auto no-scrollbar">
                  {[
                    { id: 'soul', name: 'SOUL.md | 人格' },
                    { id: 'user', name: 'USER.md | 用户' },
                    { id: 'agents', name: 'AGENTS.md | 智能体' },
                    { id: 'tools', name: 'TOOLS.md | 工具' },
                    { id: 'heartbeat', name: 'HEARTBEAT.md | 心跳' },
                    { id: 'identity', name: 'IDENTITY.md | 身份' }
                  ].map(tab => (
                    <button
                      key={tab.id} type="button" onClick={() => setActiveTab(tab.id as any)}
                      className={`flex-none px-3 py-1.5 text-[11px] font-bold rounded-lg transition-all whitespace-nowrap ${activeTab === tab.id ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-white/50'}`}
                    >
                      {tab.name}
                    </button>
                  ))}
                </div>
                <div className="flex-1 relative">
                  <textarea 
                    value={String(newSessionData[`${activeTab}Content` as keyof typeof newSessionData] || '')}
                    onChange={e => setNewSessionData(prev => ({...prev, [`${activeTab}Content`]: e.target.value}))}
                    placeholder={templates[activeTab as keyof typeof templates]}
                    className="w-full h-36 p-4 bg-transparent outline-none transition-all resize-none text-[13px] font-mono text-gray-900 border-0 focus:ring-0 leading-relaxed"
                  />
                </div>
              </div>

              </form>
              <div className="sticky bottom-0 bg-white border-t border-gray-100 pt-4 pb-6 px-6 mt-4">
                <div className="pt-2 flex gap-3">
                  <button 
                    type="button" 
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 px-4 py-2.5 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl font-bold transition-all active:scale-[0.98]"
                  >
                    取消
                  </button>
                  <button 
                    type="submit"
                    form="agent-create-form"
                    disabled={!newSessionData.name.trim()}
                    className="flex-1 px-4 py-2.5 text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl font-bold transition-all shadow-lg shadow-blue-500/20 active:scale-[0.98]"
                  >
                    {modalMode === 'create' ? '确认创建' : '保存'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Session Info Modal */}
      {isInfoModalOpen && viewingSession && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity" onClick={() => setIsInfoModalOpen(false)}></div>
          <div className="bg-white rounded-2xl border border-gray-200 w-full max-w-md overflow-hidden relative z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-gray-50/50">
              <div className="flex items-center gap-3">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 leading-tight">智能体详情</h3>
                </div>
              </div>
              <button 
                onClick={() => setIsInfoModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="space-y-4">

                <div className="group">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">智能体ID</label>
                  <p className="text-sm font-mono text-gray-900 bg-gray-50 p-3 rounded-xl border border-gray-100">{viewingSession.agentId || viewingSession.id}</p>
                </div>

                <div className="group">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">智能体名称</label>
                  <p className="text-sm text-gray-900 bg-gray-50 p-3 rounded-xl border border-gray-100">{viewingSession.name}</p>
                </div>

                <div className="group">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">独立模型配置</label>
                  <div className="flex items-center gap-2 bg-gray-50 p-3 rounded-xl border border-gray-100 min-h-[46px]">
                    <span className="text-sm font-mono text-gray-900">
                      {viewingSession.model || '未设置 (默认)'}
                    </span>
                  </div>
                </div>

                <div className="group">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Telegram Bot</label>
                  <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 text-sm text-gray-900 space-y-1">
                    <div>入口状态：{viewingSession.telegramEnabled ? '已启用' : '未启用'}</div>
                    {viewingSession.telegramBotUsername ? <div>Bot 用户名：@{viewingSession.telegramBotUsername}</div> : null}
                    {viewingSession.telegramAllowFrom ? <div>Allow From：已配置</div> : null}
                    {viewingSession.telegramWebhookUrl ? <div>Webhook URL：已配置</div> : null}
                    {viewingSession.telegramWebhookPath ? <div>Webhook Path：{viewingSession.telegramWebhookPath}</div> : null}
                    <div>Token：{viewingSession.telegramHasToken ? '已保存' : '未保存'}</div>
                  </div>
                </div>
              </div>

              <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button 
                  onClick={() => handleStartEdit(null, viewingSession)}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-blue-200 text-blue-600 hover:bg-blue-50 hover:border-blue-300 rounded-xl font-bold transition-all"
                >
                  <Edit2 className="w-4 h-4" />
                  修改
                </button>
                <button
                  onClick={() => handleUnbindTelegramBot(viewingSession.id)}
                  disabled={!viewingSession.telegramEnabled && !viewingSession.telegramHasToken && !viewingSession.telegramBotUsername}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-amber-200 text-amber-600 hover:bg-amber-50 hover:border-amber-300 rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <X className="w-4 h-4" />
                  解绑 Telegram 入口
                </button>
                <button 
                  onClick={(e) => { setIsInfoModalOpen(false); confirmDeleteSession(e, viewingSession.id); }}
                  disabled={viewingSession.id === 'main' || viewingSession.agentId === 'main'}
                  title={viewingSession.id === 'main' || viewingSession.agentId === 'main' ? 'main 为系统默认主体，不可删除' : '删除该智能体'}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-red-50 text-red-600 border border-red-100 hover:bg-red-100 hover:border-red-200 rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Trash2 className="w-4 h-4" />
                  {viewingSession.id === 'main' || viewingSession.agentId === 'main' ? 'main 不可删' : '删除'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal - outside aside to center properly */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity" onClick={() => setIsDeleteModalOpen(false)}></div>
          <div className="bg-white rounded-2xl border border-gray-200 w-full max-w-sm overflow-hidden relative z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                <Trash2 className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">删除智能体</h3>
              <p className="text-sm text-gray-500">
                确定要删除此智能体吗？此操作将清空该智能体的所有记录且不可恢复。
              </p>
            </div>
            <div className="p-4 bg-gray-50 flex gap-3 border-t border-gray-100">
              <button 
                type="button" 
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex-1 px-4 py-2.5 text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-xl font-semibold transition-all"
              >
                取消
              </button>
              <button 
                type="button" 
                onClick={handleDeleteSession}
                className="flex-1 px-4 py-2.5 text-white bg-red-600 hover:bg-red-700 rounded-xl font-semibold transition-all"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
