import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, Image, ScrollView, Platform, Modal, PermissionsAndroid, Linking } from 'react-native';
import { rw, rh, rf } from '../constants/responsive';
import { Ionicons } from '@expo/vector-icons';
import { Video } from 'expo-av';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';

// Conditionally import RNFS - only available in dev/preview builds, not Expo Go
let RNFS = null;
try {
    RNFS = require('react-native-fs');
} catch (e) {
    console.log('RNFS not available - running in Expo Go');
}

const AttachmentCard = ({ 
    attachment, 
    fileName, 
    noticeType, 
    fileMimeType,
    theme 
}) => {
    const [downloading, setDownloading] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [fileContent, setFileContent] = useState(null);

    const getFileType = () => {
        const type = noticeType?.toLowerCase();
        const mimeType = fileMimeType?.toLowerCase() || '';
        
        if (type === 'image' || mimeType.includes('image')) return 'image';
        if (type === 'video' || mimeType.includes('video')) return 'video';
        if (type === 'audio' || mimeType.includes('audio')) return 'audio';
        if (type === 'pdf' || mimeType.includes('pdf')) return 'pdf';
        if (type === 'csv' || mimeType.includes('csv')) return 'csv';
        if (type === 'text' || mimeType.includes('text')) return 'text';
        
        return 'unknown';
    };

    const getFileIcon = (type) => {
        switch (type) {
            case 'image': return 'image-outline';
            case 'video': return 'videocam-outline';
            case 'audio': return 'volume-high-outline';
            case 'pdf': return 'document-text-outline';
            case 'csv': return 'grid-outline';
            case 'text': return 'document-outline';
            default: return 'document-outline';
        }
    };

    const getFileLabel = (type) => {
        switch (type) {
            case 'image': return 'Image';
            case 'video': return 'Video';
            case 'audio': return 'Audio';
            case 'pdf': return 'PDF';
            case 'csv': return 'CSV';
            case 'text': return 'Text';
            default: return 'File';
        }
    };

    const handleViewFile = async () => {
        const fileType = getFileType();
        
        if (!attachment) {
            Alert.alert('Error', 'No file found');
            return;
        }

        setShowPreview(true);
        setPreviewLoading(true);

        if (fileType === 'text') {
            try {
                const response = await fetch(attachment);
                const text = await response.text();
                setFileContent(text);
                setPreviewLoading(false);
            } catch (error) {
                console.error('Error loading file:', error);
                Alert.alert('Error', 'Failed to load file content');
                setPreviewLoading(false);
            }
        } else {
            setPreviewLoading(false);
        }
    };

    const handleDownloadAttachment = async (url, name = "attachment") => {
        try {
            setDownloading(true);

            // Extension nikalo
            let fileExt = 'jpg';
            
            if (name && name.includes('.')) {
                fileExt = name.split('.').pop().toLowerCase();
            } else if (url.includes('.')) {
                const match = url.match(/\.([a-zA-Z0-9]+)(\?|$)/);
                if (match) fileExt = match[1].toLowerCase();
            } else if (fileMimeType) {
                const mimeMap = {
                    'image/jpeg': 'jpg',
                    'image/jpg': 'jpg', 
                    'image/png': 'png',
                    'image/gif': 'gif',
                    'image/webp': 'webp',
                    'video/mp4': 'mp4',
                    'video/quicktime': 'mov',
                    'audio/mpeg': 'mp3',
                    'audio/mp4': 'm4a',
                    'application/pdf': 'pdf',
                    'text/csv': 'csv',
                    'text/plain': 'txt',
                };
                fileExt = mimeMap[fileMimeType?.toLowerCase()] || 'file';
            }

            const timestamp = Date.now();
            const finalFileName = `notice_${timestamp}.${fileExt}`;

            // Check if media file
            const isMediaFile = /\.(jpg|jpeg|png|gif|webp|mp4|mov|avi|mp3|m4a|wav)$/i.test(finalFileName);

            if (Platform.OS === 'android') {
                const androidVersion = Platform.Version;
                
                if (isMediaFile) {
                    // Media files ke liye MediaLibrary
                    const { status } = await MediaLibrary.requestPermissionsAsync();
                    
                    if (status !== 'granted') {
                        Alert.alert('Permission Required', 'Please allow storage access.');
                        setDownloading(false);
                        return;
                    }

                    const tempUri = FileSystem.documentDirectory + finalFileName;
                    await FileSystem.downloadAsync(url, tempUri);
                    
                    const asset = await MediaLibrary.createAssetAsync(tempUri);
                    
                    Alert.alert('✅ Success', `File saved to Gallery!\n\n${finalFileName}`);
                } else {
                    // Non-media files ke liye
                    
                    // Check if RNFS is available
                    if (!RNFS) {
                        // Fallback for Expo Go - download and share
                        const tempUri = FileSystem.documentDirectory + finalFileName;
                        await FileSystem.downloadAsync(url, tempUri);
                        
                        // Check if sharing is available
                        const isAvailable = await Sharing.isAvailableAsync();
                        if (isAvailable) {
                            await Sharing.shareAsync(tempUri, {
                                UTI: fileMimeType || 'public.item',
                                mimeType: fileMimeType,
                            });
                            Alert.alert('✅ Downloaded', `File ready to save!\n\n${finalFileName}`);
                        } else {
                            Alert.alert('✅ Downloaded', `File saved to app folder:\n\n${finalFileName}\n\nNote: For direct Downloads folder access, use a development build.`);
                        }
                        setDownloading(false);
                        return;
                    }

                    // Android 10+ (API 29+) me WRITE_EXTERNAL_STORAGE ki zarurat nahi
                    if (androidVersion < 29) {
                        const granted = await PermissionsAndroid.request(
                            PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
                            {
                                title: 'Storage Permission',
                                message: 'App needs access to save files',
                                buttonPositive: 'OK',
                            }
                        );

                        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
                            Alert.alert('Permission Denied', 'Storage permission is required.');
                            setDownloading(false);
                            return;
                        }
                    }

                    // Download directly to Downloads folder using RNFS
                    const downloadPath = `${RNFS.DownloadDirectoryPath}/${finalFileName}`;
                    
                    const downloadResult = await RNFS.downloadFile({
                        fromUrl: url,
                        toFile: downloadPath,
                    }).promise;

                    if (downloadResult.statusCode === 200) {
                        Alert.alert(
                            '✅ Success', 
                            `File downloaded to Downloads folder!\n\n${finalFileName}`
                        );
                    } else {
                        throw new Error('Download failed');
                    }
                }
            } else {
                // iOS
                const { status } = await MediaLibrary.requestPermissionsAsync();
                
                if (status !== 'granted') {
                    Alert.alert('Permission Required', 'Please allow storage access.');
                    setDownloading(false);
                    return;
                }

                const tempUri = FileSystem.documentDirectory + finalFileName;
                await FileSystem.downloadAsync(url, tempUri);

                if (isMediaFile) {
                    const asset = await MediaLibrary.createAssetAsync(tempUri);
                    Alert.alert('✅ Success', `File saved to Photos!\n\n${finalFileName}`);
                } else {
                    if (!RNFS) {
                        // Expo Go fallback for iOS - share the file
                        const isAvailable = await Sharing.isAvailableAsync();
                        if (isAvailable) {
                            await Sharing.shareAsync(tempUri, {
                                UTI: fileMimeType || 'public.item',
                                mimeType: fileMimeType,
                            });
                            Alert.alert('✅ Downloaded', `File ready to save!\n\n${finalFileName}`);
                        } else {
                            Alert.alert('✅ Downloaded', `File saved to app folder:\n${finalFileName}\n\nNote: For full download functionality, use a development build.`);
                        }
                    } else {
                        Alert.alert('✅ Downloaded', `File saved:\n${finalFileName}`);
                    }
                }
            }

        } catch (err) {
            console.error('Download error:', err);
            Alert.alert('❌ Download Failed', err.message || 'Please try again.');
        } finally {
            setDownloading(false);
        }
    };

    const renderPreviewContent = () => {
        const fileType = getFileType();

        if (previewLoading) {
            return (
                <View style={styles.previewLoadingContainer}>
                    <ActivityIndicator size="large" color="#fff" />
                    <Text style={styles.previewLoadingText}>Loading...</Text>
                </View>
            );
        }

        switch (fileType) {
            case 'image':
                return (
                    <Image
                        source={{ uri: attachment }}
                        style={styles.previewImage}
                        resizeMode="contain"
                        onError={() => Alert.alert('Error', 'Failed to load image')}
                    />
                );

            case 'video':
                return (
                    <Video
                        source={{ uri: attachment }}
                        style={styles.previewVideo}
                        useNativeControls
                        resizeMode="contain"
                        shouldPlay={false}
                    />
                );

            case 'audio':
                return (
                    <View style={styles.audioPreviewContainer}>
                        <View style={styles.audioIconContainer}>
                            <Ionicons name="musical-notes" size={rf(8)} color="#fff" />
                        </View>
                        <Text style={styles.audioFileName}>{fileName || 'Audio File'}</Text>
                        <Video
                            source={{ uri: attachment }}
                            style={{ width: rw(90), height: rh(8), backgroundColor: 'rgba(255,255,255,0.1)' }}
                            useNativeControls
                            shouldPlay={false}
                            isLooping={false}
                            volume={1.0}
                            resizeMode="contain"
                        />
                    </View>
                );

            case 'pdf':
                return (
                    <View style={styles.pdfPreviewContainer}>
                        <WebView
                            source={{ 
                                uri: `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(attachment)}` 
                            }}
                            style={{ flex: 1, width: '100%', height: '100%' }}
                            startInLoadingState={true}
                            renderLoading={() => (
                                <View style={[styles.previewLoadingContainer, { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }]}>
                                    <ActivityIndicator size="large" color="#fff" />
                                    <Text style={styles.previewLoadingText}>Loading PDF...</Text>
                                </View>
                            )}
                        />
                    </View>
                );

            case 'text':
                return (
                    <View style={styles.textPreviewWrapper}>
                        <ScrollView 
                            style={styles.textPreviewContainer}
                            showsVerticalScrollIndicator={true}
                            contentContainerStyle={styles.textPreviewScrollContent}
                        >
                            <Text style={styles.textPreviewContent}>
                                {fileContent || 'Loading content...'}
                            </Text>
                        </ScrollView>
                    </View>
                );

            case 'csv':
                return (
                    <View style={styles.unsupportedContainer}>
                        <Ionicons name="document-outline" size={rf(8)} color="#fff" />
                        <Text style={styles.unsupportedText}>CSV Preview Not Available</Text>
                        <Text style={styles.unsupportedSubText}>Please download the file to view</Text>
                        <TouchableOpacity
                            style={styles.downloadButton}
                            onPress={() => handleDownloadAttachment(attachment, fileName)}
                        >
                            <Text style={styles.downloadButtonText}>Download File</Text>
                        </TouchableOpacity>
                    </View>
                );

            default:
                return (
                    <View style={styles.unsupportedContainer}>
                        <Ionicons name="document-outline" size={rf(8)} color="#fff" />
                        <Text style={styles.unsupportedText}>Preview not available</Text>
                        <TouchableOpacity
                            style={styles.downloadButton}
                            onPress={() => handleDownloadAttachment(attachment, fileName)}
                        >
                            <Text style={styles.downloadButtonText}>Download File</Text>
                        </TouchableOpacity>
                    </View>
                );
        }
    };

    const fileType = getFileType();
    const canPreview = fileType !== 'csv' && fileType !== 'unknown';

    if (!attachment) return null;

    return (
        <>
            <View style={styles.attachmentsSection}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    Attachment
                </Text>

                <View style={[styles.attachmentPreviewCard, { backgroundColor: theme.secondary, borderColor: theme.border }]}>
                    <View style={styles.attachmentPreviewContent}>
                        <View style={[styles.attachmentPreviewIcon, { backgroundColor: theme.accent + '15' }]}>
                            <Ionicons 
                                name={getFileIcon(fileType)} 
                                size={rf(2.2)} 
                                color={theme.accent} 
                            />
                        </View>
                        <View style={styles.attachmentPreviewText}>
                            <Text style={[styles.attachmentFileName, { color: theme.text }]} numberOfLines={1}>
                                {fileName || 'Attachment'}
                            </Text>
                            <Text style={[styles.attachmentFileType, { color: theme.subtext }]}>
                                {getFileLabel(fileType)}
                            </Text>
                        </View>
                    </View>
                    <View style={styles.attachmentActions}>
                        {canPreview && (
                            <TouchableOpacity
                                style={[styles.attachmentActionButton, { backgroundColor: theme.accent }]}
                                onPress={handleViewFile}
                                disabled={downloading}
                            >
                                <Ionicons name="eye" size={rf(1.5)} color="#fff" />
                            </TouchableOpacity>
                        )}

                        <TouchableOpacity
                            style={[styles.attachmentActionButton, { backgroundColor: theme.accent }]}
                            onPress={() => handleDownloadAttachment(attachment, fileName || 'attachment')}
                            disabled={downloading}
                        >
                            {downloading ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <Ionicons name="download" size={rf(1.5)} color="#fff" />
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            <Modal
                visible={showPreview}
                transparent
                animationType="fade"
                onRequestClose={() => {
                    setShowPreview(false);
                    setFileContent(null);
                }}
            >
                <View style={styles.previewOverlay}>
                    <View style={styles.previewHeader}>
                        <TouchableOpacity onPress={() => {
                            setShowPreview(false);
                            setFileContent(null);
                        }}>
                            <View style={styles.previewHeaderButton}>
                                <Ionicons name="close" size={rf(2.8)} color="#fff" />
                                <Text style={styles.previewHeaderLabel}>Close</Text>
                            </View>
                        </TouchableOpacity>
                        <Text style={styles.previewTitle} numberOfLines={1}>
                            {fileName}
                        </Text>
                        <TouchableOpacity 
                            onPress={() => handleDownloadAttachment(attachment, fileName || 'attachment')}
                            disabled={downloading}
                        >
                            <View style={styles.previewHeaderButton}>
                                {downloading ? (
                                    <ActivityIndicator color="#fff" size="small" />
                                ) : (
                                    <>
                                        <Ionicons name="download" size={rf(2.8)} color="#fff" />
                                        <Text style={styles.previewHeaderLabel}>Download</Text>
                                    </>
                                )}
                            </View>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.previewContent}>
                        {renderPreviewContent()}
                    </View>
                </View>
            </Modal>
        </>
    );
};

const styles = StyleSheet.create({
    attachmentsSection: { 
        marginBottom: rh(2.5),
    },
    sectionTitle: {
        fontSize: rf(1.6),
        fontWeight: '600',
        marginBottom: rh(1.2),
    },
    attachmentPreviewCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderRadius: rw(2),
        paddingHorizontal: rw(3.5),
        paddingVertical: rh(1.5),
    },
    attachmentPreviewContent: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    attachmentPreviewIcon: {
        width: rw(12),
        height: rw(12),
        borderRadius: rw(2.5),
        justifyContent: 'center',
        alignItems: 'center',
    },
    attachmentPreviewText: {
        flex: 1,
        marginLeft: rw(3),
    },
    attachmentFileName: {
        fontSize: rf(1.5),
        fontWeight: '600',
        marginBottom: rh(0.4),
    },
    attachmentFileType: {
        fontSize: rf(1.3),
    },
    attachmentActions: {
        flexDirection: 'row',
        gap: rw(2.5),
        marginLeft: rw(2),
    },
    attachmentActionButton: {
        width: rw(8),
        height: rw(8),
        borderRadius: rw(1),
        justifyContent: 'center',
        alignItems: 'center',
    },
    previewOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.95)',
    },
    previewHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        paddingHorizontal: rw(4),
        paddingVertical: rh(2),
        backgroundColor: 'rgba(0,0,0,0.7)',
    },
    previewHeaderButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: rw(1),
    },
    previewHeaderLabel: {
        color: '#fff',
        fontSize: rf(1.3),
        fontWeight: '600',
    },
    previewTitle: {
        color: '#fff',
        fontSize: rf(1.4),
        fontWeight: '600',
        textAlign: 'center',
        flex: 1,
        marginHorizontal: rw(2),
    },
    previewContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    previewLoadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    previewLoadingText: {
        color: '#fff',
        fontSize: rf(1.6),
        marginTop: rh(2),
    },
    previewImage: {
        width: '100%',
        height: '100%',
    },
    previewVideo: {
        width: '100%',
        height: '80%',
    },
    audioPreviewContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: rw(4),
    },
    audioIconContainer: {
        width: rw(30),
        height: rw(30),
        borderRadius: rw(15),
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: rh(3),
    },
    audioFileName: {
        color: '#fff',
        fontSize: rf(1.8),
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: rh(3),
    },
    pdfPreviewContainer: {
        flex: 1,
        width: '100%',
        height: '100%',
    },
    textPreviewWrapper: {
        flex: 1,
        width: '100%',
    },
    textPreviewContainer: {
        flex: 1,
        width: '100%',
    },
    textPreviewScrollContent: {
        paddingHorizontal: rw(4),
        paddingVertical: rh(2),
    },
    textPreviewContent: {
        color: '#fff',
        fontSize: rf(1.5),
        lineHeight: rf(2.2),
        fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    },
    unsupportedContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: rw(4),
    },
    unsupportedText: {
        color: '#fff',
        fontSize: rf(1.8),
        fontWeight: '600',
        marginTop: rh(2),
        marginBottom: rh(1),
    },
    unsupportedSubText: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: rf(1.4),
        marginBottom: rh(3),
    },
    downloadButton: {
        backgroundColor: '#fff',
        paddingHorizontal: rw(6),
        paddingVertical: rh(1.5),
        borderRadius: rw(2.5),
    },
    downloadButtonText: {
        color: '#000',
        fontSize: rf(1.5),
        fontWeight: '700',
    },
});

export default AttachmentCard;