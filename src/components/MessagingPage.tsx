import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, where, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile, Volunteer } from '../types';
import { Icon, Card, Button, TextField, Chip } from './ui/M3Components';
import { toast } from 'sonner';

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  content: string;
  timestamp: Timestamp;
  read: boolean;
}

interface Conversation {
  id: string;
  participantId: string;
  participantName: string;
  participantRole?: string;
  lastMessage: string;
  lastMessageTime: Timestamp;
  unreadCount: number;
}

interface MessagingPageProps {
  currentUser: UserProfile | null;
  teamMembers: Volunteer[];
  onBack: () => void;
  initialRecipientId?: string;
  initialRecipientName?: string;
}

export const MessagingPage: React.FC<MessagingPageProps> = ({
  currentUser,
  teamMembers,
  onBack,
  initialRecipientId,
  initialRecipientName
}) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Mock conversations for demo purposes
  useEffect(() => {
    if (!currentUser) return;

    // Create mock conversations from team members
    const mockConversations: Conversation[] = teamMembers.slice(0, 5).map((member, index) => ({
      id: `conv-${member.id || index}`,
      participantId: member.id || `member-${index}`,
      participantName: member.name || 'Team Member',
      participantRole: member.role,
      lastMessage: index === 0 ? 'On my way to the incident location.' : 
                   index === 1 ? 'Need backup at sector 7.' :
                   index === 2 ? 'Incident resolved. Returning to base.' :
                   'Available for new assignments.',
      lastMessageTime: Timestamp.fromDate(new Date(Date.now() - index * 3600000)),
      unreadCount: index === 0 ? 2 : 0
    }));

    setConversations(mockConversations);

    // If initial recipient is set, create/select that conversation
    if (initialRecipientId && initialRecipientName) {
      const existingConv = mockConversations.find(c => c.participantId === initialRecipientId);
      if (existingConv) {
        setSelectedConversation(existingConv);
      } else {
        const newConv: Conversation = {
          id: `conv-${initialRecipientId}`,
          participantId: initialRecipientId,
          participantName: initialRecipientName,
          lastMessage: '',
          lastMessageTime: Timestamp.now(),
          unreadCount: 0
        };
        setConversations(prev => [newConv, ...prev]);
        setSelectedConversation(newConv);
      }
    }
  }, [currentUser, teamMembers, initialRecipientId, initialRecipientName]);

  // Load messages when conversation is selected
  useEffect(() => {
    if (!selectedConversation) {
      setMessages([]);
      return;
    }

    // Mock messages for demo
    const mockMessages: Message[] = [
      {
        id: '1',
        senderId: selectedConversation.participantId,
        senderName: selectedConversation.participantName,
        receiverId: currentUser?.uid || '',
        content: 'Hey, I received the incident assignment.',
        timestamp: Timestamp.fromDate(new Date(Date.now() - 3600000)),
        read: true
      },
      {
        id: '2',
        senderId: currentUser?.uid || '',
        senderName: currentUser?.displayName || 'You',
        receiverId: selectedConversation.participantId,
        content: 'Great! Please proceed to the location and update me on arrival.',
        timestamp: Timestamp.fromDate(new Date(Date.now() - 3500000)),
        read: true
      },
      {
        id: '3',
        senderId: selectedConversation.participantId,
        senderName: selectedConversation.participantName,
        receiverId: currentUser?.uid || '',
        content: selectedConversation.lastMessage || 'On my way now.',
        timestamp: Timestamp.fromDate(new Date(Date.now() - 1800000)),
        read: false
      }
    ];

    setMessages(mockMessages);
  }, [selectedConversation, currentUser]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    return conversations.filter(c => 
      c.participantName.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [conversations, searchQuery]);

  const filteredTeamMembers = useMemo(() => {
    if (!searchQuery.trim()) return teamMembers;
    return teamMembers.filter(m => 
      m.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.role?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [teamMembers, searchQuery]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation || !currentUser) return;

    setIsLoading(true);
    try {
      const newMsg: Message = {
        id: `msg-${Date.now()}`,
        senderId: currentUser.uid || '',
        senderName: currentUser.displayName || 'You',
        receiverId: selectedConversation.participantId,
        content: newMessage.trim(),
        timestamp: Timestamp.now(),
        read: false
      };

      setMessages(prev => [...prev, newMsg]);
      setNewMessage('');

      // Update conversation last message
      setConversations(prev => prev.map(c => 
        c.id === selectedConversation.id 
          ? { ...c, lastMessage: newMessage.trim(), lastMessageTime: Timestamp.now() }
          : c
      ));

      toast.success('Message sent');
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartNewChat = (member: Volunteer) => {
    const existingConv = conversations.find(c => c.participantId === member.id);
    if (existingConv) {
      setSelectedConversation(existingConv);
    } else {
      const newConv: Conversation = {
        id: `conv-${member.id}`,
        participantId: member.id || '',
        participantName: member.name || 'Team Member',
        participantRole: member.role,
        lastMessage: '',
        lastMessageTime: Timestamp.now(),
        unreadCount: 0
      };
      setConversations(prev => [newConv, ...prev]);
      setSelectedConversation(newConv);
    }
    setShowNewChat(false);
    setSearchQuery('');
  };

  const formatTime = (timestamp: Timestamp) => {
    const date = timestamp.toDate();
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="h-full flex flex-col bg-[var(--color-background)]">
      {/* Header */}
      <div className="flex items-center gap-4 px-4 py-3 bg-[var(--color-surface-container)] border-b border-[var(--color-outline-variant)]">
        <button 
          onClick={onBack}
          className="p-2 rounded-lg hover:bg-[var(--color-surface-variant)] transition-colors"
          aria-label="Go back"
        >
          <Icon name="arrow_back" size={24} />
        </button>
        <div className="flex-1">
          <h1 className="text-lg font-semibold text-[var(--color-on-surface)]">Messages</h1>
          <p className="text-xs text-[var(--color-on-surface-variant)]">
            {conversations.length} conversations
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowNewChat(true)}
          className="p-2 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:shadow-lg transition-all"
          aria-label="New message"
        >
          <Icon name="edit" size={20} />
        </motion.button>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Conversations List */}
        <div className={`${selectedConversation ? 'hidden md:flex' : 'flex'} flex-col w-full md:w-80 border-r border-[var(--color-outline-variant)] bg-[var(--color-surface)]`}>
          {/* Search */}
          <div className="p-3 border-b border-[var(--color-outline-variant)]">
            <TextField
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leadingIcon="search"
            />
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto">
            {filteredConversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full p-6 text-center">
                <Icon name="chat_bubble_outline" size={48} className="text-[var(--color-outline)] mb-4" />
                <p className="text-sm text-[var(--color-on-surface-variant)]">No conversations yet</p>
                <Button 
                  variant="tonal" 
                  icon="add"
                  onClick={() => setShowNewChat(true)}
                  className="mt-4"
                >
                  Start a chat
                </Button>
              </div>
            ) : (
              filteredConversations.map((conv) => (
                <motion.button
                  key={conv.id}
                  whileHover={{ backgroundColor: 'var(--color-surface-variant)' }}
                  onClick={() => setSelectedConversation(conv)}
                  className={`w-full p-4 flex items-start gap-3 border-b border-[var(--color-outline-variant)] transition-colors ${
                    selectedConversation?.id === conv.id ? 'bg-[var(--color-primary-container)]' : ''
                  }`}
                >
                  <div className="w-12 h-12 rounded-full bg-[var(--color-primary)]/20 flex items-center justify-center flex-shrink-0">
                    <Icon name="person" size={24} className="text-[var(--color-primary)]" />
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-semibold text-[var(--color-on-surface)] truncate text-sm">
                        {conv.participantName}
                      </h3>
                      <span className="text-xs text-[var(--color-outline)] flex-shrink-0">
                        {formatTime(conv.lastMessageTime)}
                      </span>
                    </div>
                    {conv.participantRole && (
                      <p className="text-xs text-[var(--color-primary)] mb-1">{conv.participantRole}</p>
                    )}
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-[var(--color-on-surface-variant)] truncate pr-2">
                        {conv.lastMessage || 'No messages yet'}
                      </p>
                      {conv.unreadCount > 0 && (
                        <span className="w-5 h-5 rounded-full bg-[var(--color-primary)] text-[var(--color-on-primary)] text-xs font-bold flex items-center justify-center flex-shrink-0">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.button>
              ))
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className={`${selectedConversation ? 'flex' : 'hidden md:flex'} flex-1 flex-col bg-[var(--color-background)]`}>
          {selectedConversation ? (
            <>
              {/* Chat Header */}
              <div className="flex items-center gap-3 px-4 py-3 bg-[var(--color-surface-container)] border-b border-[var(--color-outline-variant)]">
                <button 
                  onClick={() => setSelectedConversation(null)}
                  className="md:hidden p-2 rounded-lg hover:bg-[var(--color-surface-variant)]"
                >
                  <Icon name="arrow_back" size={20} />
                </button>
                <div className="w-10 h-10 rounded-full bg-[var(--color-primary)]/20 flex items-center justify-center">
                  <Icon name="person" size={20} className="text-[var(--color-primary)]" />
                </div>
                <div className="flex-1">
                  <h2 className="font-semibold text-[var(--color-on-surface)]">
                    {selectedConversation.participantName}
                  </h2>
                  {selectedConversation.participantRole && (
                    <p className="text-xs text-[var(--color-on-surface-variant)]">
                      {selectedConversation.participantRole}
                    </p>
                  )}
                </div>
                <button className="p-2 rounded-lg hover:bg-[var(--color-surface-variant)]">
                  <Icon name="more_vert" size={20} />
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg) => {
                  const isOwn = msg.senderId === currentUser?.uid;
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[75%] ${isOwn ? 'order-2' : 'order-1'}`}>
                        <div className={`px-4 py-3 rounded-2xl ${
                          isOwn 
                            ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] rounded-br-md' 
                            : 'bg-[var(--color-surface-container)] text-[var(--color-on-surface)] rounded-bl-md'
                        }`}>
                          <p className="text-sm">{msg.content}</p>
                        </div>
                        <p className={`text-xs text-[var(--color-outline)] mt-1 ${isOwn ? 'text-right' : 'text-left'}`}>
                          {formatTime(msg.timestamp)}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <div className="p-4 bg-[var(--color-surface-container)] border-t border-[var(--color-outline-variant)]">
                <div className="flex items-center gap-2">
                  <button className="p-2 rounded-lg hover:bg-[var(--color-surface-variant)] text-[var(--color-on-surface-variant)]">
                    <Icon name="attach_file" size={20} />
                  </button>
                  <div className="flex-1">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder="Type a message..."
                      className="w-full px-4 py-2.5 bg-[var(--color-surface)] rounded-full text-sm text-[var(--color-on-surface)] placeholder:text-[var(--color-outline)] border border-[var(--color-outline-variant)] focus:border-[var(--color-primary)] focus:outline-none transition-colors"
                    />
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || isLoading}
                    className="p-3 rounded-full bg-[var(--color-primary)] text-[var(--color-on-primary)] disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg transition-all"
                  >
                    <Icon name="send" size={20} />
                  </motion.button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
              <div className="w-20 h-20 rounded-full bg-[var(--color-surface-container)] flex items-center justify-center mb-4">
                <Icon name="chat" size={40} className="text-[var(--color-outline)]" />
              </div>
              <h3 className="text-lg font-semibold text-[var(--color-on-surface)] mb-2">
                Select a conversation
              </h3>
              <p className="text-sm text-[var(--color-on-surface-variant)] max-w-sm">
                Choose a conversation from the list or start a new chat with a team member.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* New Chat Modal */}
      <AnimatePresence>
        {showNewChat && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setShowNewChat(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[var(--color-surface-container)] rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between p-4 border-b border-[var(--color-outline-variant)]">
                <h2 className="text-lg font-semibold text-[var(--color-on-surface)]">New Message</h2>
                <button 
                  onClick={() => setShowNewChat(false)}
                  className="p-2 rounded-lg hover:bg-[var(--color-surface-variant)]"
                >
                  <Icon name="close" size={20} />
                </button>
              </div>
              <div className="p-4">
                <TextField
                  placeholder="Search team members..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  leadingIcon="search"
                />
              </div>
              <div className="max-h-80 overflow-y-auto">
                {filteredTeamMembers.map((member) => (
                  <button
                    key={member.id}
                    onClick={() => handleStartNewChat(member)}
                    className="w-full p-4 flex items-center gap-3 hover:bg-[var(--color-surface-variant)] transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full bg-[var(--color-primary)]/20 flex items-center justify-center">
                      <Icon name="person" size={20} className="text-[var(--color-primary)]" />
                    </div>
                    <div className="flex-1 text-left">
                      <h3 className="font-medium text-[var(--color-on-surface)]">{member.name}</h3>
                      <p className="text-xs text-[var(--color-on-surface-variant)]">{member.role}</p>
                    </div>
                    <Chip 
                      label={member.status || 'Offline'} 
                      color={member.status === 'Active' ? 'success' : 'default'} 
                    />
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
