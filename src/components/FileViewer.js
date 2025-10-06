import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Image, Alert, Linking, ActivityIndicator } from 'react-native';
import { useTheme } from '../themes/ThemeContext';
import { rw, rh, rf } from '../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const FileViewer = ({ visible, fileUrl, fileType, fileName, onClose }) => {
    const { theme } = useTheme();
    const [downloading, setDownloading] = useState(false);
    const [webViewError, setWebViewError] = useState(false);

    // Get base URL from your API
    const BASE_URL = 'http://YOUR_SERVER_IP/storage/'; // Update this with your server URL

    // Complete file URL
    const getCompleteUrl = (url) => {
        if (!url) return null;
        
        // If URL already starts with http, return as is
        if (url.startsWith('http://') || url.startsWith('https://')) {
            return url;
        }
        
        // Otherwise, prepend base URL
        return BASE_URL + url;
    };

    const completeFileUrl = getCompleteUrl(fileUrl);

    const getFileIcon = () => {
        switch (fileType?.toLowerCase()) {
            case 'image': return 'image';
            case 'video': return 'videocam';
            case 'pdf': return 'document-text';
            case 'audio': return 'musical-notes';
            case 'csv':
            case 'text': return 'document';
            default: return 'document-attach';
        }
    };

    const handleDownload = async () => {
        try {
            setDownloading(true);
            
            if (!completeFileUrl) {
                Alert.alert('Error', 'File URL is not available');
                return;
            }

            const fileExtension = fileName ? fileName.split('.').pop() : 'file';
            const fileUri = FileSystem.documentDirectory + `download_${Date.now()}.${fileExtension}`;
            
            console.log('Downloading from:', completeFileUrl);
            console.log('Saving to:', fileUri);
            
            const downloadResult = await FileSystem.downloadAsync(completeFileUrl, fileUri);
            
            console.log('Download result:', downloadResult);
            
            if (downloadResult.status === 200) {
                const canShare = await Sharing.isAvailableAsync();
                if (canShare) {
                    await Sharing.shareAsync(downloadResult.uri);
                } else {
                    Alert.alert('Success', 'File downloaded successfully!');
                }
            } else {
                Alert.alert('Error', 'Failed to download file');
            }
        } catch (error) {
            console.error('Download error:', error);
            Alert.alert('Error', 'Failed to download file: ' + error.message);
        } finally {
            setDownloading(false);
        }
    };

    const handleOpenExternal = async () => {
        try {
            if (!completeFileUrl) {
                Alert.alert('Error', 'File URL is not available');
                return;
            }

            console.log('Opening URL:', completeFileUrl);
            
            const supported = await Linking.canOpenURL(completeFileUrl);
            if (supported) {
                await Linking.openURL(completeFileUrl);
            } else {
                Alert.alert('Error', 'Cannot open this file type');
            }
        } catch (error) {
            console.error('Open error:', error);
            Alert.alert('Error', 'Failed to open file: ' + error.message);
        }
    };

    const renderContent = () => {
        if (!completeFileUrl) {
            return (
                <View style={styles.emptyContainer}>
                    <Ionicons name="alert-circle-outline" size={rf(5)} color={theme.subtext} />
                    <Text style={[styles.emptyText, { color: theme.subtext }]}>File not available</Text>
                    <Text style={[styles.debugText, { color: theme.subtext }]}>
                        URL: {fileUrl || 'null'}
                    </Text>
                </View>
            );
        }

        switch (fileType?.toLowerCase()) {
            case 'image':
                return (
                    <Image
                        source={{ uri: completeFileUrl }}
                        style={styles.imagePreview}
                        resizeMode="contain"
                        onError={(error) => {
                            console.error('Image load error:', error.nativeEvent.error);
                            Alert.alert('Error', 'Failed to load image');
                        }}
                    />
                );

            case 'pdf':
                if (webViewError) {
                    return (
                        <View style={styles.errorContainer}>
                            <Ionicons name="document-text-outline" size={rf(8)} color={theme.accent} />
                            <Text style={[styles.errorText, { color: theme.text }]}>
                                Unable to display PDF in viewer
                            </Text>
                            <TouchableOpacity
                                style={[styles.openButton, { backgroundColor: theme.accent }]}
                                onPress={handleOpenExternal}
                            >
                                <Ionicons name="open-outline" size={rf(2)} color="#FFFFFF" />
                                <Text style={styles.openButtonText}>Open in Browser</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.openButton, { backgroundColor: theme.secondary, marginTop: rh(1) }]}
                                onPress={handleDownload}
                            >
                                <Ionicons name="download-outline" size={rf(2)} color={theme.accent} />
                                <Text style={[styles.openButtonText, { color: theme.accent }]}>Download PDF</Text>
                            </TouchableOpacity>
                        </View>
                    );
                }

                return (
                    <WebView
                        source={{ 
                            uri: `https://docs.google.com/viewer?url=${encodeURIComponent(completeFileUrl)}&embedded=true` 
                        }}
                        style={styles.webView}
                        startInLoadingState={true}
                        renderLoading={() => (
                            <View style={styles.loadingContainer}>
                                <ActivityIndicator size="large" color={theme.accent} />
                                <Text style={[styles.loadingText, { color: theme.subtext }]}>
                                    Loading PDF...
                                </Text>
                            </View>
                        )}
                        onError={(syntheticEvent) => {
                            const { nativeEvent } = syntheticEvent;
                            console.error('WebView error:', nativeEvent);
                            setWebViewError(true);
                        }}
                        onHttpError={(syntheticEvent) => {
                            const { nativeEvent } = syntheticEvent;
                            console.error('WebView HTTP error:', nativeEvent);
                            setWebViewError(true);
                        }}
                    />
                );

            case 'video':
            case 'audio':
                return (
                    <View style={styles.mediaContainer}>
                        <Ionicons 
                            name={fileType === 'video' ? 'videocam' : 'musical-notes'} 
                            size={rf(8)} 
                            color={theme.accent} 
                        />
                        <Text style={[styles.mediaText, { color: theme.text }]}>
                            {fileType === 'video' ? 'Video File' : 'Audio File'}
                        </Text>
                        <Text style={[styles.mediaSubtext, { color: theme.subtext }]}>
                            {fileName || 'media file'}
                        </Text>
                        <TouchableOpacity
                            style={[styles.openButton, { backgroundColor: theme.accent }]}
                            onPress={handleOpenExternal}
                        >
                            <Ionicons name="play" size={rf(2)} color="#FFFFFF" />
                            <Text style={styles.openButtonText}>Open in Player</Text>
                        </TouchableOpacity>
                    </View>
                );

            case 'csv':
            case 'text':
                return (
                    <WebView
                        source={{ uri: completeFileUrl }}
                        style={styles.webView}
                        startInLoadingState={true}
                        renderLoading={() => (
                            <View style={styles.loadingContainer}>
                                <ActivityIndicator size="large" color={theme.accent} />
                            </View>
                        )}
                        onError={(syntheticEvent) => {
                            console.error('WebView error:', syntheticEvent.nativeEvent);
                        }}
                    />
                );

            default:
                return (
                    <View style={styles.defaultContainer}>
                        <Ionicons name={getFileIcon()} size={rf(8)} color={theme.accent} />
                        <Text style={[styles.defaultText, { color: theme.text }]}>
                            {fileName || 'Attachment'}
                        </Text>
                        <Text style={[styles.defaultSubtext, { color: theme.subtext }]}>
                            {fileType?.toUpperCase() || 'UNKNOWN'} File
                        </Text>
                        <TouchableOpacity
                            style={[styles.openButton, { backgroundColor: theme.accent, marginTop: rh(2) }]}
                            onPress={handleOpenExternal}
                        >
                            <Ionicons name="open-outline" size={rf(2)} color="#FFFFFF" />
                            <Text style={styles.openButtonText}>Open File</Text>
                        </TouchableOpacity>
                    </View>
                );
        }
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={false}
            onRequestClose={onClose}
        >
            <View style={[styles.container, { backgroundColor: theme.background }]}>
                <View style={[styles.header, { backgroundColor: theme.secondary, borderBottomColor: theme.border }]}>
                    <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                        <Ionicons name="close" size={rf(2.5)} color={theme.text} />
                    </TouchableOpacity>
                    <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
                        {fileName || 'Attachment'}
                    </Text>
                    <TouchableOpacity 
                        onPress={handleDownload} 
                        style={styles.downloadButton}
                        disabled={downloading}
                    >
                        <Ionicons 
                            name={downloading ? "hourglass-outline" : "download-outline"} 
                            size={rf(2.5)} 
                            color={downloading ? theme.subtext : theme.accent} 
                        />
                    </TouchableOpacity>
                </View>

                <View style={styles.content}>
                    {renderContent()}
                </View>

                <View style={[styles.footer, { backgroundColor: theme.secondary, borderTopColor: theme.border }]}>
                    <View style={styles.footerInfo}>
                        <Ionicons name={getFileIcon()} size={rf(2)} color={theme.accent} />
                        <Text style={[styles.footerText, { color: theme.text }]} numberOfLines={1}>
                            {fileType?.toUpperCase() || 'FILE'} • {fileName || 'Attachment'}
                        </Text>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: rh(6),
        paddingHorizontal: rw(4),
        paddingBottom: rh(2),
        borderBottomWidth: 1,
    },
    closeButton: { padding: rw(2) },
    title: { flex: 1, fontSize: rf(1.8), fontWeight: '600', marginHorizontal: rw(3) },
    downloadButton: { padding: rw(2) },
    content: { flex: 1 },
    imagePreview: { flex: 1, width: '100%', height: '100%' },
    webView: { flex: 1 },
    loadingContainer: { 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center',
        gap: rh(1),
    },
    loadingText: {
        fontSize: rf(1.4),
        marginTop: rh(1),
    },
    mediaContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: rw(4) },
    mediaText: { fontSize: rf(2), fontWeight: '600', marginTop: rh(2) },
    mediaSubtext: { fontSize: rf(1.4), marginTop: rh(0.5), marginBottom: rh(3) },
    openButton: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        gap: rw(2), 
        paddingHorizontal: rw(6), 
        paddingVertical: rh(1.5), 
        borderRadius: rw(3) 
    },
    openButtonText: { color: '#FFFFFF', fontSize: rf(1.6), fontWeight: '600' },
    defaultContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: rw(4) },
    defaultText: { fontSize: rf(2), fontWeight: '600', marginTop: rh(2) },
    defaultSubtext: { fontSize: rf(1.4), marginTop: rh(1) },
    emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: rh(2), padding: rw(4) },
    emptyText: { fontSize: rf(1.8), fontWeight: '500' },
    debugText: { fontSize: rf(1.2), marginTop: rh(1), textAlign: 'center' },
    errorContainer: { 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        padding: rw(4),
        gap: rh(1.5),
    },
    errorText: { 
        fontSize: rf(1.6), 
        fontWeight: '500',
        textAlign: 'center',
        marginVertical: rh(1),
    },
    footer: { paddingHorizontal: rw(4), paddingVertical: rh(1.5), borderTopWidth: 1 },
    footerInfo: { flexDirection: 'row', alignItems: 'center', gap: rw(2) },
    footerText: { fontSize: rf(1.4), flex: 1 },
});

export default FileViewer;