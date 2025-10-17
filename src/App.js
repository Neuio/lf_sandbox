import React, { useState, useEffect } from 'react';
import { Layout, Input, Button, Spin, message, Modal, Form } from 'antd';

const { Sider, Content } = Layout;


const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    message.success(`Скопировано: ${text}`);
  } catch {
    message.error('Не удалось скопировать');
  }
};

function cleanMarkdownLink(text) {
  if (typeof text !== 'string') return text;
  const regex = /\[(.*?)\]\(.*?\)/;
  const match = text.match(regex);
  return match ? match[1] : text;
}

const App = () => {
  const [jsonInput, setJsonInput] = useState('{}');
  const [htmlOutput, setHtmlOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [backgroundEnabled, setBackgroundEnabled] = useState(false); // фон по умолчанию выключен
  const [form] = Form.useForm();

  const [apiUrl, setApiUrl] = useState('');
  const [apiKey, setApiKey] = useState('');

  const [userInfo, setUserInfo] = useState({
    user_tabnum: null,
    fio: null,
    pos_key: null,
  });

  useEffect(() => {
    const savedUrl = localStorage.getItem('langflowApiUrl') || '';
    const savedKey = localStorage.getItem('langflowApiKey') || '';
    setApiUrl(savedUrl);
    setApiKey(savedKey);
    form.setFieldsValue({ apiUrl: savedUrl, apiKey: savedKey });
  }, [form]);

useEffect(() => {
  try {
    const parsed = JSON.parse(jsonInput);
    const root = Array.isArray(parsed) && parsed.length > 0 ? parsed[0] : parsed;

    const user_tabnum = cleanMarkdownLink(root.user_tabnum);
    const fio = cleanMarkdownLink(root.dataset?.current_status?.person_data?.fio);
    const pos_key = cleanMarkdownLink(root.dataset?.current_status?.person_data?.pos_key);

    setUserInfo({ user_tabnum, fio, pos_key });
  } catch {
    setUserInfo({ user_tabnum: null, fio: null, pos_key: null });
  }
}, [jsonInput]);

  const generateSessionId = () => {
    if (window.crypto && window.crypto.randomUUID) {
      return window.crypto.randomUUID();
    }
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
  };

  const showModal = () => {
    setIsModalVisible(true);
  };

  const handleOk = () => {
    form
      .validateFields()
      .then(values => {
        setApiUrl(values.apiUrl);
        setApiKey(values.apiKey);
        localStorage.setItem('langflowApiUrl', values.apiUrl);
        localStorage.setItem('langflowApiKey', values.apiKey);
        setIsModalVisible(false);
        message.success('Настройки сохранены');
      })
      .catch(() => {
        message.error('Заполните корректно поля');
      });
  };

  const handleCancel = () => {
    setIsModalVisible(false);
  };

  const handleSend = async () => {
    if (!apiUrl) {
      message.error('Сначала укажите URL в настройках');
      return;
    }
    try {
      setLoading(true);

      const parsedData = JSON.parse(jsonInput);

      const payload = {
        output_type: "text",
        input_type: "text",
        input_value: JSON.stringify(parsedData),
        session_id: generateSessionId()
      };

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey || '',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) throw new Error(`Ошибка сети ${response.status}`);

      const data = await response.json();

      const html =
        data?.data?.html_output ||
        data?.outputs?.[0]?.outputs?.[0]?.results?.text?.text?.trim() ||
        data?.outputs?.[0]?.outputs?.[0]?.outputs?.text?.message ||
        JSON.stringify(data, null, 2);

      setHtmlOutput(html);
    } catch (error) {
      message.error('Ошибка отправки или неверный JSON');
    } finally {
      setLoading(false);
    }
  };

  const toggleBackground = () => {
    setBackgroundEnabled(prev => !prev);
    message.info(`Фон ${!backgroundEnabled ? 'включен' : 'выключен'}`);
  };

  return (
    <>
      <Layout style={{ height: '100vh' }}>
        <Sider width="50%" style={{ padding: 16, position: 'relative' }}>
          <Input.TextArea
            value={jsonInput}
            onChange={e => setJsonInput(e.target.value)}
            rows={20}
            style={{
              fontFamily: 'monospace',
              position: 'relative',
              zIndex: 2,
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              borderRadius: 4,
              color: '#fff'
            }}
            disabled={loading}
          />
          {backgroundEnabled && (
            <img
              src="https://static0.gamerantimages.com/wordpress/wp-content/uploads/2025/09/solo-leveling-throne-new-hit-anime.jpg"
              alt="фон"
              style={{
                position: 'absolute',
                top: 70,
                left: 16,
                right: 16,
                bottom: 16,
                width: 'calc(100% - 32px)',
                height: 'calc(100% - 86px)',
                objectFit: 'cover',
                opacity: 0.05,
                zIndex: 1,
                pointerEvents: 'none',
                borderRadius: 4,
              }}
            />
          )}
          <div style={{ marginTop: 16, position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Button type="primary" onClick={handleSend} disabled={loading}>
              Отправить
            </Button>
            <Button onClick={showModal} disabled={loading}>
              Настройки
            </Button>
            <Button onClick={toggleBackground} disabled={loading}>
              {backgroundEnabled ? '성진우' : '성진우'}
            </Button>
            <div style={{ color: '#fff', fontSize: 14, minWidth: 200, cursor: 'pointer' }}>
              {userInfo.user_tabnum && (
                <div onClick={() => copyToClipboard(userInfo.user_tabnum)} title="Кликните для копирования">
                  <b>TAB_NUM:</b> {userInfo.user_tabnum}
                </div>
              )}
              {userInfo.pos_key && (
                <div onClick={() => copyToClipboard(userInfo.pos_key)} title="Кликните для копирования">
                  <b>POS_KEY:</b> {userInfo.pos_key}
                </div>
              )}
              {userInfo.fio && (
                <div onClick={() => copyToClipboard(userInfo.fio)} title="Кликните для копирования">
                  <b>FIO:</b> {userInfo.fio}
                </div>
              )}
            </div>
          </div>
        </Sider>
        <Content style={{ padding: 16, backgroundColor: '#fff', overflow: 'auto' }}>
          {loading ? <Spin /> : <div dangerouslySetInnerHTML={{ __html: htmlOutput }} />}
        </Content>
      </Layout>

      <Modal title="Настройки Langflow" visible={isModalVisible} onOk={handleOk} onCancel={handleCancel}>
        <Form form={form} layout="vertical" initialValues={{ apiUrl, apiKey }}>
          <Form.Item
            name="apiUrl"
            label="URL API Langflow"
            rules={[
              { required: true, message: 'Введите URL' },
              { type: 'url', message: 'Введите корректный URL' }
            ]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="apiKey" label="API Key (опционально)">
            <Input.Password />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default App;
