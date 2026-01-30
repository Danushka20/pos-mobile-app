import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS, TYPOGRAPHY } from '../theme/theme';
import { getGeminiAPIKey } from '../services/geminiService';

interface ChatMessage {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
  isNew?: boolean;
}

interface ChatBotProps {
  visible: boolean;
  onClose: () => void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const ChatBot: React.FC<ChatBotProps> = ({ visible, onClose }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      text: 'Hello! 👋 I\'m your study assistant. Ask me anything about your subjects, study tips, or improvement plans!',
      sender: 'bot',
      timestamp: new Date(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const messageBlinkAnims = useRef<{ [key: string]: Animated.Value }>({}).current;

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  // Create and run blink animation for each new bot message
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage && lastMessage.sender === 'bot' && lastMessage.isNew) {
      const msgId = lastMessage.id;
      
      // Create animation for this specific message
      if (!messageBlinkAnims[msgId]) {
        messageBlinkAnims[msgId] = new Animated.Value(0);
      }

      const blinkAnim = messageBlinkAnims[msgId];

      // Run blink animation 3 times (3 seconds total)
      Animated.sequence([
        Animated.timing(blinkAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: false,
        }),
        Animated.timing(blinkAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: false,
        }),
        Animated.timing(blinkAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: false,
        }),
        Animated.timing(blinkAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: false,
        }),
        Animated.timing(blinkAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: false,
        }),
        Animated.timing(blinkAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: false,
        }),
      ]).start(() => {
        // After animation completes, clear the isNew flag
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === msgId ? { ...msg, isNew: false } : msg
          )
        );
      });
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!inputText.trim()) return;

    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      text: inputText.trim(),
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      // Get AI response
      const apiKey = getGeminiAPIKey();

      if (!apiKey) {
        throw new Error('API key not configured');
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `You are a helpful study assistant. Answer the user's question concisely and helpfully. User question: ${inputText}`,
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 500,
            },
          }),
        }
      );

      if (!response.ok) {
        throw new Error('API error');
      }

      const data = await response.json();
      let aiText = '';

      // Extract text from response
      if (data.candidates && data.candidates[0]) {
        const candidate = data.candidates[0];

        if (candidate.content && candidate.content.parts && candidate.content.parts[0] && candidate.content.parts[0].text) {
          aiText = candidate.content.parts[0].text;
        } else if (candidate.text) {
          aiText = candidate.text;
        } else if (candidate.parts && candidate.parts[0] && candidate.parts[0].text) {
          aiText = candidate.parts[0].text;
        }
      }

      if (!aiText) {
        throw new Error('No response from AI');
      }

      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: aiText,
        sender: 'bot',
        timestamp: new Date(),
        isNew: true,
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 2).toString(),
        text: '❌ Sorry, I couldn\'t process your request. Please try again.',
        sender: 'bot',
        timestamp: new Date(),
        isNew: true,
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const renderMessage = (message: ChatMessage) => {
    const isUser = message.sender === 'user';
    let opacityStyle: any = {};

    if (message.isNew && !isUser && messageBlinkAnims[message.id]) {
      opacityStyle = {
        opacity: messageBlinkAnims[message.id].interpolate({
          inputRange: [0, 1],
          outputRange: [0.4, 1],
        }),
      };
    }

    return (
      <Animated.View
        key={message.id}
        style={[
          styles.messageContainer,
          isUser ? styles.userMessageContainer : styles.botMessageContainer,
          opacityStyle,
        ]}
      >
        <View
          style={[
            styles.messageBubble,
            isUser
              ? { backgroundColor: COLORS.primary, marginLeft: SPACING.lg }
              : { backgroundColor: COLORS.light.surface, marginRight: SPACING.lg },
          ]}
        >
          <Text
            style={[
              styles.messageText,
              isUser ? { color: COLORS.white } : { color: COLORS.light.text },
            ]}
          >
            {message.text}
          </Text>
        </View>
      </Animated.View>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 40 : 0}
      >
        <View style={styles.overlay}>
          <View style={styles.chatContainer}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: COLORS.primary }]}>
              <Text style={styles.headerTitle}>💬 Study Assistant</Text>
              <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Messages */}
            <ScrollView
              ref={scrollViewRef}
              style={styles.messagesContainer}
              contentContainerStyle={styles.messagesContent}
              showsVerticalScrollIndicator={false}
            >
              {messages.map((message) => renderMessage(message))}
              {isLoading && (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color={COLORS.primary} />
                  <Text style={[styles.loadingText, { color: COLORS.light.textSecondary }]}>
                    AI is thinking...
                  </Text>
                </View>
              )}
            </ScrollView>

            {/* Input */}
            <View style={[styles.inputContainer, { backgroundColor: COLORS.light.surface }]}>
              <TextInput
                style={[
                  styles.textInput,
                  { color: COLORS.light.text, borderColor: COLORS.light.border },
                ]}
                placeholder="Ask me anything..."
                placeholderTextColor={COLORS.light.textSecondary}
                value={inputText}
                onChangeText={setInputText}
                editable={!isLoading}
                multiline
              />
              <TouchableOpacity
                style={[
                  styles.sendButton,
                  { backgroundColor: COLORS.primary, opacity: isLoading ? 0.6 : 1 },
                ]}
                onPress={sendMessage}
                disabled={isLoading || !inputText.trim()}
              >
                <Text style={styles.sendButtonText}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  chatContainer: {
    height: SCREEN_HEIGHT * 0.75,
    backgroundColor: COLORS.light.background,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    ...SHADOWS.lg,
    overflow: 'hidden',
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontWeight: '700',
    color: COLORS.white,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: SPACING.md,
  },
  messagesContent: {
    paddingVertical: SPACING.md,
    gap: SPACING.md,
  },
  messageContainer: {
    flexDirection: 'row',
    marginVertical: SPACING.xs,
  },
  userMessageContainer: {
    justifyContent: 'flex-end',
  },
  botMessageContainer: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '75%',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
  },
  messageText: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontWeight: '500',
    lineHeight: 20,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginVertical: SPACING.md,
  },
  loadingText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontWeight: '500',
  },
  inputContainer: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.light.border,
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    maxHeight: 100,
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontWeight: '500',
  },
  sendButton: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 60,
  },
  sendButtonText: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default ChatBot;
