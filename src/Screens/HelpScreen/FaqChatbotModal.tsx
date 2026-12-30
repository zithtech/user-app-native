import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Modal,
    FlatList,
    TextInput,
    Keyboard,
    Platform,
    ScrollView,
    Alert,
    Animated,
    Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS } from '../../lib/responsive';
import { BRAND, FONT_CAP } from '../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../HomeScreen/HomeScreenComponents/HomeUI';
import { HapticFeedbackTypes } from 'react-native-haptic-feedback';
import { useHaptic } from '../../hooks/useHaptic';
import { useCreateSupportTicketMutation } from '../../service/ticketsApi';
import { useSelector } from 'react-redux';
import { socket } from '../../Socket/socket';
import moment from 'moment';

type Message = {
    id: string;
    text: string;
    sender: 'me' | 'bot' | 'admin' | 'system';
    timestamp: number;
    action?: 'create_ticket' | 'go_documents' | 'return_ai' | 'pick_category' | null;
};

// `label` goes into the request's subject, which the support team sees.
const CATEGORY_OPTIONS = [
    { key: 'payment', label: '💰 Payment', title: 'Payment', icon: 'credit-card-outline', color: '#047857', darkColor: '#34D399' },
    { key: 'lost_item', label: '🔍 Lost Item', title: 'Lost item', icon: 'bag-personal-outline', color: '#C2570C', darkColor: '#FB923C' },
    { key: 'app_crash', label: '🐛 App Issue', title: 'App problem', icon: 'bug-outline', color: '#7C3AED', darkColor: '#A78BFA' },
    { key: 'account', label: '👤 Account', title: 'Account', icon: 'account-outline', color: '#0E7490', darkColor: '#22D3EE' },
    { key: 'driver_issue', label: '🚗 Driver Issue', title: 'Driver', icon: 'steering', color: '#2563EB', darkColor: '#60A5FA' },
    { key: 'safety', label: '🛡️ Safety', title: 'Safety', icon: 'shield-check-outline', color: '#DC2626', darkColor: '#F87171' },
    { key: 'general', label: '❓ Other', title: 'Something else', icon: 'help-circle-outline', color: '#475569', darkColor: '#CBD5E1' },
];

interface QuickReply {
    label: string;
    detail: string;
    text: string;
    icon: string;
    color: string;
    darkColor: string;
    /** Goes to a person instead of the assistant. */
    team?: boolean;
}

const QUICK_REPLIES: QuickReply[] = [
    { label: 'Find my driver', detail: 'Location and contact', text: 'Where is my driver?', icon: 'map-marker-radius', color: '#2563EB', darkColor: '#60A5FA' },
    { label: 'Lost an item', detail: 'Get help finding it', text: 'I lost an item', icon: 'bag-personal-outline', color: '#C2570C', darkColor: '#FB923C' },
    { label: 'Payment', detail: 'Fares and problems', text: 'I have a payment issue', icon: 'credit-card-outline', color: '#047857', darkColor: '#34D399' },
    { label: 'Safety', detail: 'Tell us your concern', text: 'I have a safety concern', icon: 'shield-check-outline', color: '#DC2626', darkColor: '#F87171' },
    { label: 'Talk to our team', detail: '', text: '', icon: 'headset', color: '#7C3AED', darkColor: '#A78BFA', team: true },
];

const TypingIndicator = ({ color }: { color: string }) => {
    const dot1 = useRef(new Animated.Value(0)).current;
    const dot2 = useRef(new Animated.Value(0)).current;
    const dot3 = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const animateDot = (dot: Animated.Value, delay: number) => {
            return Animated.sequence([
                Animated.delay(delay),
                Animated.loop(
                    Animated.sequence([
                        Animated.timing(dot, { toValue: 1, duration: 300, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
                        Animated.timing(dot, { toValue: 0, duration: 300, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
                        Animated.delay(600),
                    ])
                )
            ]);
        };
        Animated.parallel([
            animateDot(dot1, 0),
            animateDot(dot2, 150),
            animateDot(dot3, 300),
        ]).start();
    }, [dot1, dot2, dot3]);

    const dotStyle = (dot: Animated.Value) => ({
        transform: [{ translateY: dot.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }],
        backgroundColor: color,
    });

    return (
        <View style={styles.typing}>
            <Animated.View style={[styles.typingDot, dotStyle(dot1)]} />
            <Animated.View style={[styles.typingDot, dotStyle(dot2)]} />
            <Animated.View style={[styles.typingDot, dotStyle(dot3)]} />
        </View>
    );
};

const FaqChatbotModal = ({ visible, onClose }: any) => {
    const { isDark, palette } = useHomePalette();
    const { triggerHaptic } = useHaptic();
    const insets = useSafeAreaInsets();
    const flatListRef = useRef<FlatList>(null);

    const [messages, setMessages] = useState<Message[]>([]);
    const [inputText, setInputText] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [failCount, setFailCount] = useState(0);
    const [showCategoryPicker, setShowCategoryPicker] = useState(false);

    // Live Chat State
    const [isLiveMode, setIsLiveMode] = useState(false);
    const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
    const timeoutTimerRef = useRef<any>(null);

    const user = useSelector((state: any) => state.userSlice?.user);
    const firstName = (user?.full_name || user?.name || '').split(' ')[0] || '';
    const [createTicket] = useCreateSupportTicketMutation();

    // KeyboardAvoidingView does not lift the field inside a full screen Android modal.
    const [keyboard, setKeyboard] = useState(0);
    useEffect(() => {
        const shown = Keyboard.addListener('keyboardDidShow', event => setKeyboard(event.endCoordinates.height));
        const hidden = Keyboard.addListener('keyboardDidHide', () => setKeyboard(0));
        return () => {
            shown.remove();
            hidden.remove();
        };
    }, []);

    useEffect(() => {
        if (visible && messages.length === 0) {
            const greetingName = firstName ? ` ${firstName}` : ' there';
            setMessages([
                {
                    id: Date.now().toString(),
                    text: `Hi${greetingName}! 👋 I'm your T2Drive Assistant. How can I help you today?`,
                    sender: 'bot',
                    timestamp: Date.now(),
                },
            ]);
        }
    }, [visible, messages.length, firstName]);

    useEffect(() => {
        if (isLiveMode && activeTicketId) {
            const joinRoom = () => {
                socket.emit("joinSupportTicket", {
                    ticketId: activeTicketId,
                    userId: user?.id,
                    userType: 'user'
                });
            };

            if (socket.connected) {
                joinRoom();
            } else {
                socket.connect();
            }

            socket.on("connect", joinRoom);

            startTimeoutTimer();

            const handleReceive = (data: any) => {
                if (data.sender_type === 'admin') {
                    clearTimeoutTimer();
                }

                const isFromMe = data.sender_id === user?.id;
                if (isFromMe) return;

                setMessages((prev) => {
                    if (prev.find(m => m.id === data.id)) return prev;
                    return [...prev, {
                        id: data.id,
                        text: data.message,
                        sender: data.sender_type === 'admin' ? 'admin' : 'system',
                        timestamp: new Date(data.created_at).getTime()
                    }];
                });
                triggerHaptic(HapticFeedbackTypes.notificationSuccess);
            };

            const handleSwitch = (data: any) => {
                if (data.ticketId === activeTicketId) {
                    setIsLiveMode(false);
                    setActiveTicketId(null);
                    clearTimeoutTimer();
                    setMessages((prev) => [...prev,
                    {
                        id: 'sys-end-' + Date.now(),
                        text: "Chat with our team ended",
                        sender: 'system',
                        timestamp: Date.now()
                    },
                    {
                        id: Date.now().toString(),
                        text: "I'm back! Is there anything else I can help you with?",
                        sender: 'bot',
                        timestamp: Date.now()
                    }
                    ]);
                    triggerHaptic(HapticFeedbackTypes.notificationSuccess);
                }
            };

            socket.on("receiveSupportMessage", handleReceive);
            socket.on("SWITCH_TO_AI", handleSwitch);

            return () => {
                socket.off("connect", joinRoom);
                socket.off("receiveSupportMessage", handleReceive);
                socket.off("SWITCH_TO_AI", handleSwitch);
                clearTimeoutTimer();
            };
        }
    }, [isLiveMode, activeTicketId, user]);

    const startTimeoutTimer = () => {
        clearTimeoutTimer();
        timeoutTimerRef.current = setTimeout(() => {
            handleAgentTimeout();
        }, 300000);
    };

    const clearTimeoutTimer = () => {
        if (timeoutTimerRef.current) {
            clearTimeout(timeoutTimerRef.current);
            timeoutTimerRef.current = null;
        }
    };

    const handleAgentTimeout = () => {
        const fallbackMsg: Message = {
            id: 'timeout-' + Date.now(),
            text: "Our team is busy right now, but your request is saved. You can find it under Your requests on the Help page.",
            sender: 'bot',
            timestamp: Date.now(),
            action: 'return_ai'
        };
        setMessages((prev) => [...prev, fallbackMsg]);
        triggerHaptic(HapticFeedbackTypes.notificationWarning);
    };

    const generateBotResponse = (userText: string): { text: string; action?: Message['action'] } => {
        const text = userText.toLowerCase();

        // Greeting Intent detection (supports hii, hellooo, helo, heyy, yo, etc.)
        const greetingRegex = /\b(hi+|hello+|he+y+|helo+|hola|yo|greetings|good\s*(morning|afternoon|evening))\b/i;
        if (greetingRegex.test(text)) {
            const greetingName = firstName ? ` ${firstName}` : '';
            return { text: `Hello${greetingName}! 👋 How can I assist you today?` };
        }

        // Advanced AI Logic Additions for Riders
        if (text.includes('lost') || text.includes('item') || text.includes('forgot') || text.includes('belonging')) {
            return {
                text: "Sorry to hear that. Check your car first. If you still can't find it, our team can help.",
                action: 'create_ticket',
            };
        }

        if (/\b(safe|safety|unsafe|danger|emergency|accident|sos)\b/.test(text)) {
            return {
                text: 'If you are in danger now, call 112. On a trip, you can also tap SOS on your trip page. For anything else, tell our team what happened.',
                action: 'create_ticket',
            };
        }

        if (text.includes('where') || text.includes('driver') || text.includes('arriving') || text.includes('late')) {
            return { text: "Your driver's location is shown live on the map. If the driver is delayed, you can call or message them using the icons on the ride screen." };
        }

        if (text.includes('cancel') || text.includes('fee') || text.includes('charge')) {
            return { text: "Cancelling is free for a short time after a driver accepts. After that, or once the driver has arrived, a cancellation fee may apply as per the T2Drive policy (no fee for reasons like the driver being too far or unsafe driving). An unpaid fee must be paid before your next booking: see Profile > Fees and refunds. If you were unfairly charged, please open a ticket." };
        }

        if (text.includes('price') || text.includes('fare') || text.includes('payment') || text.includes('money')) {
            return {
                text: 'Your fare is based on travel time, so it can change from the estimate if the trip takes longer or shorter. If a payment went wrong, our team can check it.',
                action: 'create_ticket',
            };
        }

        if (text.includes('ticket') || text.includes('human') || text.includes('agent') || text.includes('talk to')) {
            return {
                text: "Our support team can help. Tap the button below to start.",
                action: 'create_ticket',
            };
        }

        // Tiered Misunderstanding Logic
        const nextFail = failCount + 1;
        setFailCount(nextFail);

        if (nextFail === 1) {
            return { text: "I'm sorry, I didn't quite get that. Could you try rephrasing? I can help with finding a lost item, payment issues, or ride tracking." };
        }

        if (nextFail === 2) {
            return { text: "I'm still having trouble understanding. Maybe one of the quick options below is what you need?" };
        }

        if (nextFail >= 3) {
            return {
                text: "I'm still learning! 😅 Since I can't find a clear answer, let's talk to a real person from our support team.",
                action: 'create_ticket'
            };
        }

        return {
            text: "I want to make sure you get the help you need. Let's connect you to an agent.",
            action: 'create_ticket',
        };
    };

    const handleShowCategoryPicker = () => {
        setShowCategoryPicker(true);
        setMessages((prev) => [...prev, {
            id: 'cat-prompt-' + Date.now(),
            text: "What do you need help with?",
            sender: 'bot',
            timestamp: Date.now(),
            action: 'pick_category',
        }]);
        triggerHaptic(HapticFeedbackTypes.impactLight);
    };

    const handleCategorySelected = async (categoryKey: string) => {
        const categoryLabel = CATEGORY_OPTIONS.find(c => c.key === categoryKey)?.label || categoryKey;
        setShowCategoryPicker(false);
        const sendingId = 'sys-transfer-' + Date.now();
        const setSending = (text: string) =>
            setMessages((prev) => prev.map(message => (message.id === sendingId ? { ...message, text } : message)));

        setMessages((prev) => [...prev,
        {
            id: 'cat-selected-' + Date.now(),
            text: CATEGORY_OPTIONS.find(c => c.key === categoryKey)?.title || categoryKey,
            sender: 'me',
            timestamp: Date.now(),
        },
        {
            id: sendingId,
            text: "Sending your request to our team",
            sender: 'system',
            timestamp: Date.now(),
        }
        ]);

        const userId = user?.id;
        if (!userId) {
            setSending('Request not sent');
            Alert.alert('Error', 'Please log in to create a ticket.');
            return;
        }

        try {
            const res = await createTicket({
                user_id: userId,
                subject: `${categoryLabel} - Live Support`,
                description: `User requested live support via chatbot. Category: ${categoryKey}`,
                priority: 'high',
                category: categoryKey,
            }).unwrap();

            const ticketId = res.data.id;
            setActiveTicketId(ticketId);
            setIsLiveMode(true);
            setSending('Request sent. Our team will reply here.');
            triggerHaptic(HapticFeedbackTypes.notificationSuccess);
        } catch (error) {
            setSending('Request not sent');
            Alert.alert('Request not sent', 'Check your internet connection and try again.');
        }
    };

    const handleReturnToAI = () => {
        if (activeTicketId) {
            // Without the type the server looks for a driver's request and this one stays open.
            socket.emit("endSupportChat", { ticketId: activeTicketId, userId: user?.id, userType: 'user' });
        }
        setIsLiveMode(false);
        setActiveTicketId(null);
        clearTimeoutTimer();
        setMessages((prev) => [...prev,
        {
            id: 'sys-end-' + Date.now(),
            text: "Chat with our team ended",
            sender: 'system',
            timestamp: Date.now()
        },
        {
            id: Date.now().toString(),
            text: "I'm back! Is there anything else I can help you with?",
            sender: 'bot',
            timestamp: Date.now()
        }
        ]);
    };

    const confirmEndChat = () => {
        Alert.alert(
            "End this chat?",
            "Your request to our team will be closed.",
            [
                { text: "End chat", onPress: handleReturnToAI, style: "destructive" },
                                { text: "Keep chatting", style: "cancel" }
            ]
        );
    };

    const handleSend = (text: string) => {
        if (!text.trim()) return;

        const userMsg: Message = {
            id: Date.now().toString(),
            text: text.trim(),
            sender: 'me',
            timestamp: Date.now(),
        };

        setMessages((prev) => [...prev, userMsg]);
        setInputText('');
        triggerHaptic(HapticFeedbackTypes.impactLight);

        if (isLiveMode && activeTicketId) {
            socket.emit("sendSupportMessage", {
                ticketId: activeTicketId,
                senderId: user?.id,
                senderType: 'user',
                message: text.trim()
            });
            if (!timeoutTimerRef.current) startTimeoutTimer();
        } else {
            setIsTyping(true);
            setTimeout(() => {
                setIsTyping(false);
                const response = generateBotResponse(text);
                setMessages((prev) => [...prev, {
                    id: Date.now().toString(),
                    text: response.text,
                    sender: 'bot',
                    timestamp: Date.now(),
                    action: response.action || null,
                }]);
                triggerHaptic(HapticFeedbackTypes.notificationSuccess);
            }, 1500);
        }
    };

    const ask = (reply: QuickReply) => (reply.team ? handleShowCategoryPicker() : handleSend(reply.text));
    const tint = (color: string) => color + (isDark ? '33' : '1F');

    const avatar = (admin: boolean) => (
        <View style={[styles.avatar, { backgroundColor: admin ? '#04805D' : BRAND }]}>
            <MaterialCommunityIcons name={admin ? 'account' : 'robot-happy'} size={mS(18)} color="#FFFFFF" />
        </View>
    );

    const pill = (icon: string, label: string, onPress: () => void) => (
        <TouchableOpacity style={styles.pill} onPress={onPress} activeOpacity={0.85} accessibilityRole="button">
            <MaterialCommunityIcons name={icon} size={mS(20)} color="#FFFFFF" />
            <Text maxFontSizeMultiplier={FONT_CAP} style={styles.pillText}>{label}</Text>
        </TouchableOpacity>
    );

    const renderMessage = ({ item }: { item: Message }) => {
        if (item.sender === 'system') {
            return (
                <View style={[styles.system, { backgroundColor: palette.tint }]}>
                    <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.systemText, { color: palette.body }]}>{item.text}</Text>
                </View>
            );
        }

        const isMe = item.sender === 'me';
        const isAdmin = item.sender === 'admin';
        const textColor = isMe ? styles.white : { color: palette.heading };
        return (
            <View style={styles.message}>
                <View style={[styles.row, isMe && styles.rowMe]}>
                    {!isMe && avatar(isAdmin)}
                    <View style={[styles.bubble, isMe ? styles.bubbleMe : [styles.bubbleBot, { backgroundColor: palette.surface, borderColor: palette.line }]]}>
                        {isAdmin && (
                            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.sender, { color: palette.success }]}>Support team</Text>
                        )}
                        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.messageText, textColor]}>{item.text}</Text>
                        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.time, isMe ? styles.timeMe : { color: palette.body }]}>
                            {moment(item.timestamp).format('h:mm A')}
                        </Text>
                    </View>
                </View>

                {item.action === 'create_ticket' && !isLiveMode && !showCategoryPicker && (
                    <View style={styles.action}>{pill('headset', 'Chat with our team', handleShowCategoryPicker)}</View>
                )}
                {item.action === 'return_ai' && isLiveMode && (
                    <View style={styles.action}>{pill('robot-happy', 'Back to assistant', handleReturnToAI)}</View>
                )}
                {item.action === 'pick_category' && showCategoryPicker && (
                    <View style={styles.categories}>
                        {CATEGORY_OPTIONS.map(category => {
                            const color = isDark ? category.darkColor : category.color;
                            return (
                                <TouchableOpacity
                                    key={category.key}
                                    style={[styles.category, { backgroundColor: palette.surface, borderColor: palette.line }]}
                                    onPress={() => handleCategorySelected(category.key)}
                                    activeOpacity={0.7}
                                    accessibilityRole="button"
                                >
                                    <View style={[styles.categoryIcon, { backgroundColor: tint(color) }]}>
                                        <MaterialCommunityIcons name={category.icon} size={mS(18)} color={color} />
                                    </View>
                                    <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.categoryText, { color: palette.heading }]}>{category.title}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                )}
            </View>
        );
    };

    const start = (
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.startContent}>
            <LinearGradient colors={isDark ? ['#071C48', '#0B3180'] : ['#0050D0', '#1F78FF']} style={styles.scene}>
                <Svg width={150} height={150} viewBox="0 0 150 150" style={styles.bot}>
                    <Circle cx={78} cy={78} r={70} fill="#FFFFFF" opacity={isDark ? 0.06 : 0.1} />
                    <Path d="M78 40 V24" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" />
                    <Circle cx={78} cy={20} r={7} fill="#FFC93C" />
                    <Rect x={24} y={62} width={12} height={28} rx={6} fill="#FFC93C" />
                    <Rect x={120} y={62} width={12} height={28} rx={6} fill="#FFC93C" />
                    <Rect x={34} y={38} width={88} height={74} rx={28} fill="#FFFFFF" />
                    <Rect x={45} y={52} width={66} height={42} rx={19} fill="#0B2A6B" />
                    <Circle cx={64} cy={69} r={6} fill="#5EEAD4" />
                    <Circle cx={92} cy={69} r={6} fill="#5EEAD4" />
                    <Path d="M69 81 Q78 88 87 81" stroke="#5EEAD4" strokeWidth={4} strokeLinecap="round" fill="none" />
                </Svg>
                <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={styles.hello}>{firstName ? `Hi ${firstName}!` : 'Hi there!'}</Text>
                <Text maxFontSizeMultiplier={FONT_CAP} style={styles.helloText}>Pick a topic or type{'\n'}your question below</Text>
            </LinearGradient>

            <View style={styles.tiles}>
                {QUICK_REPLIES.filter(reply => !reply.team).map(reply => (
                    <TouchableOpacity
                        key={reply.label}
                        style={[styles.tile, { backgroundColor: palette.surface, borderColor: palette.line }]}
                        onPress={() => ask(reply)}
                        activeOpacity={0.7}
                        accessibilityRole="button"
                    >
                        <View style={[styles.tileIcon, { backgroundColor: tint(isDark ? reply.darkColor : reply.color) }]}>
                            <MaterialCommunityIcons name={reply.icon} size={mS(24)} color={isDark ? reply.darkColor : reply.color} />
                        </View>
                        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.tileTitle, { color: palette.heading }]}>{reply.label}</Text>
                        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.tileText, { color: palette.body }]}>{reply.detail}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            <TouchableOpacity style={styles.team} onPress={handleShowCategoryPicker} activeOpacity={0.85} accessibilityRole="button">
                <LinearGradient colors={['#7C3AED', '#5B21B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.teamCard}>
                    <View style={styles.teamIcon}>
                        <MaterialCommunityIcons name="headset" size={mS(24)} color="#5B21B6" />
                    </View>
                    <View style={styles.flex}>
                        <Text maxFontSizeMultiplier={FONT_CAP} style={styles.teamTitle}>Talk to our team</Text>
                        <Text maxFontSizeMultiplier={FONT_CAP} style={styles.teamText}>Chat with a real person</Text>
                    </View>
                    <MaterialCommunityIcons name="arrow-right" size={mS(22)} color="#FFFFFF" />
                </LinearGradient>
            </TouchableOpacity>
        </ScrollView>
    );

    const answered = messages.some(message => message.sender === 'admin');
    // Android's keyboard height leaves out the navigation bar; the iPhone's includes it.
    const footSpace = keyboard && Platform.OS === 'ios' ? 10 : Math.max(insets.bottom, 10);
    const canSend = inputText.trim().length > 0;

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="fullScreen"
            statusBarTranslucent={true}
            navigationBarTranslucent={true}
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={[styles.flex, { backgroundColor: palette.background, paddingBottom: keyboard }]}>
                <View style={[isDark ? styles.topDark : styles.topLight, { paddingTop: insets.top }]}>
                    <View style={styles.header}>
                        <TouchableOpacity onPress={onClose} style={styles.back} accessibilityRole="button" accessibilityLabel="Close chat">
                            <MaterialCommunityIcons name="arrow-left" size={mS(24)} color="#FFFFFF" />
                        </TouchableOpacity>
                        <View style={styles.headerIcon}>
                            <MaterialCommunityIcons name={isLiveMode ? 'headset' : 'robot-happy'} size={mS(22)} color={BRAND} />
                        </View>
                        <View style={styles.flex}>
                            <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={styles.headerTitle}>
                                {isLiveMode ? 'Support team' : 'T2Drive Assistant'}
                            </Text>
                            <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={styles.headerText}>
                                {!isLiveMode ? 'Automatic answers' : answered ? 'You’re chatting with our team' : 'Waiting for a reply'}
                            </Text>
                        </View>
                        {isLiveMode && (
                            <TouchableOpacity onPress={confirmEndChat} style={styles.end} accessibilityRole="button">
                                <Text maxFontSizeMultiplier={FONT_CAP} style={styles.endText}>End chat</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>

                {messages.length <= 1 && !isLiveMode ? <View style={styles.flex}>{start}</View> : (
                    <FlatList
                        ref={flatListRef}
                        style={styles.flex}
                        data={messages}
                        keyExtractor={(item) => item.id}
                        renderItem={renderMessage}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.list}
                        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
                        onLayout={() => flatListRef.current?.scrollToEnd()}
                        ListFooterComponent={isTyping ? (
                            <View style={styles.row} accessible accessibilityLabel="Typing">
                                {avatar(false)}
                                <View style={[styles.bubble, styles.bubbleBot, { backgroundColor: palette.surface, borderColor: palette.line }]}>
                                    <TypingIndicator color={palette.link} />
                                </View>
                            </View>
                        ) : null}
                    />
                )}

                <View style={[styles.foot, { backgroundColor: palette.surface, borderColor: palette.line, paddingBottom: footSpace }]}>
                    {messages.length > 1 && !isLiveMode && !isTyping && !showCategoryPicker && (
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                            style={styles.chips}
                            contentContainerStyle={styles.chipsContent}
                        >
                            {QUICK_REPLIES.map(reply => (
                                <TouchableOpacity
                                    key={reply.label}
                                    style={[styles.chip, { backgroundColor: palette.background, borderColor: palette.line }]}
                                    onPress={() => ask(reply)}
                                    activeOpacity={0.7}
                                    accessibilityRole="button"
                                >
                                    <MaterialCommunityIcons name={reply.icon} size={mS(18)} color={isDark ? reply.darkColor : reply.color} />
                                    <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.chipText, { color: palette.heading }]}>{reply.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    )}
                    <View style={styles.inputRow}>
                        <TextInput
                            style={[styles.input, { color: palette.heading, backgroundColor: palette.background, borderColor: palette.fieldBorder }]}
                            placeholder={isLiveMode ? 'Message our team' : 'Type your question'}
                            placeholderTextColor={palette.placeholder}
                            maxFontSizeMultiplier={FONT_CAP}
                            value={inputText}
                            onChangeText={setInputText}
                            multiline
                        />
                        <TouchableOpacity
                            style={[styles.send, !canSend && { backgroundColor: palette.tint }]}
                            onPress={() => handleSend(inputText)}
                            disabled={!canSend}
                            accessibilityRole="button"
                            accessibilityLabel="Send"
                            accessibilityState={{ disabled: !canSend }}
                        >
                            <MaterialCommunityIcons name="send" size={mS(20)} color={canSend ? '#FFFFFF' : palette.link} />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    flex: { flex: 1 },
    white: { color: '#FFFFFF' },
    topLight: { backgroundColor: '#0050D0' },
    topDark: { backgroundColor: '#071C48' },
    header: { minHeight: 64, flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: GUTTER },
    back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    headerIcon: { width: 42, height: 42, marginRight: 12, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
    headerTitle: { color: '#FFFFFF', fontSize: mS(18), lineHeight: mS(24), fontWeight: '800', letterSpacing: -0.3 },
    headerText: { color: '#DCE9FF', fontSize: mS(13), lineHeight: mS(18) },
    end: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 24, backgroundColor: '#FFFFFF' },
    endText: { color: '#B91C1C', fontSize: mS(14), fontWeight: '700' },

    startContent: { paddingBottom: 20 },
    scene: { minHeight: 184, justifyContent: 'center', paddingLeft: GUTTER, paddingRight: 150, paddingBottom: 36, overflow: 'hidden', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
    bot: { position: 'absolute', right: 8, top: 0 },
    hello: { color: '#FFFFFF', fontSize: mS(26), lineHeight: mS(33), fontWeight: '800', letterSpacing: -0.6 },
    helloText: { marginTop: 4, color: '#DCE9FF', fontSize: mS(15), lineHeight: mS(21) },
    // The first tiles sit over the foot of the scene.
    tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: -28, paddingHorizontal: GUTTER },
    tile: { flexBasis: '45%', flexGrow: 1, minHeight: 122, padding: 14, borderWidth: 1, borderRadius: 20 },
    tileIcon: { width: 44, height: 44, marginBottom: 10, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    tileTitle: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
    tileText: { fontSize: mS(13), lineHeight: mS(18) },
    team: { marginTop: 10, marginHorizontal: GUTTER },
    teamCard: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20 },
    teamIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
    teamTitle: { color: '#FFFFFF', fontSize: mS(17), lineHeight: mS(23), fontWeight: '800', letterSpacing: -0.2 },
    teamText: { color: '#FFFFFF', fontSize: mS(13), lineHeight: mS(18) },

    list: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 6 },
    message: { marginBottom: 14 },
    row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
    rowMe: { justifyContent: 'flex-end' },
    avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    bubble: { maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
    bubbleBot: { borderWidth: 1, borderBottomLeftRadius: 6 },
    bubbleMe: { backgroundColor: BRAND, borderBottomRightRadius: 6 },
    sender: { fontSize: mS(13), lineHeight: mS(18), fontWeight: '700' },
    messageText: { fontSize: mS(15), lineHeight: mS(22) },
    time: { marginTop: 2, alignSelf: 'flex-end', fontSize: mS(12), lineHeight: mS(16) },
    timeMe: { color: '#E3EDFF' },
    typing: { height: 20, flexDirection: 'row', alignItems: 'center', gap: 4 },
    typingDot: { width: 7, height: 7, borderRadius: 4 },
    system: { alignSelf: 'center', marginTop: 4, marginBottom: 18, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16 },
    systemText: { textAlign: 'center', fontSize: mS(13), lineHeight: mS(18), fontWeight: '600' },
    action: { marginTop: 10, marginLeft: 40, flexDirection: 'row' },
    pill: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, borderRadius: 24, backgroundColor: BRAND },
    pillText: { color: '#FFFFFF', fontSize: mS(15), fontWeight: '700' },
    categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, marginLeft: 40 },
    category: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingRight: 14, borderWidth: 1, borderRadius: 24 },
    categoryIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    categoryText: { fontSize: mS(14), fontWeight: '600' },

    foot: { borderTopWidth: 1, paddingTop: 10 },
    chips: { flexGrow: 0, marginBottom: 10 },
    chipsContent: { gap: 8, paddingHorizontal: 16 },
    chip: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderWidth: 1, borderRadius: 24 },
    chipText: { fontSize: mS(14), fontWeight: '600' },
    inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 16 },
    input: { flex: 1, minHeight: 50, maxHeight: 120, paddingHorizontal: 18, paddingTop: 13, paddingBottom: 13, borderWidth: 1, borderRadius: 25, fontSize: mS(15) },
    send: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: BRAND },
});

export default FaqChatbotModal;
