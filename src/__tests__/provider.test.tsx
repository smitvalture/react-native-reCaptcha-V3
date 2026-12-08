import { createRef, useEffect } from 'react';
import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import ReCaptcha, {
  ReCaptchaError,
  ReCaptchaProvider,
  isReCaptchaError,
  useReCaptcha,
  type GoogleRecaptchaRefAttributes,
  type ReCaptchaContextValue,
} from '../index';
import {
  TEST_BASE_URL,
  TEST_SITE_KEY,
  fireWebViewError,
  loadAndReady,
  sendWebViewMessage,
} from './helpers';

describe('ReCaptchaError codes', () => {
  it('rejects with a ReCaptchaError that keeps the old message and adds a code', async () => {
    const ref = createRef<GoogleRecaptchaRefAttributes>();
    render(
      <ReCaptcha ref={ref} siteKey={TEST_SITE_KEY} baseUrl={TEST_BASE_URL} />
    );
    loadAndReady();

    const first = ref.current!.getToken('login');
    const second = ref.current!.getToken('login');
    sendWebViewMessage({ type: 'VERIFY', token: 't' });
    await second;

    const error = await first.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(ReCaptchaError);
    expect(isReCaptchaError(error)).toBe(true);
    expect((error as ReCaptchaError).code).toBe('SUPERSEDED');
    expect((error as Error).message).toMatch(/superseded/i);
  });

  it('uses ABORTED for an aborted signal', async () => {
    const ref = createRef<GoogleRecaptchaRefAttributes>();
    render(
      <ReCaptcha ref={ref} siteKey={TEST_SITE_KEY} baseUrl={TEST_BASE_URL} />
    );
    loadAndReady();

    const controller = new AbortController();
    controller.abort();
    await expect(
      ref.current!.getToken('login', { signal: controller.signal })
    ).rejects.toMatchObject({ code: 'ABORTED' });
  });

  it('uses EXECUTION_ERROR and keeps Google’s message when execute fails', async () => {
    const ref = createRef<GoogleRecaptchaRefAttributes>();
    const onError = jest.fn();
    render(
      <ReCaptcha
        ref={ref}
        siteKey={TEST_SITE_KEY}
        baseUrl={TEST_BASE_URL}
        onError={onError}
      />
    );
    loadAndReady();

    const p = ref.current!.getToken('login');
    sendWebViewMessage({ type: 'ERROR', error: 'Invalid site key' });

    await expect(p).rejects.toMatchObject({
      code: 'EXECUTION_ERROR',
      message: 'Invalid site key',
    });
    expect(onError).toHaveBeenCalledWith('Invalid site key', 'EXECUTION_ERROR');
  });

  it('uses NETWORK_ERROR when the WebView fails', async () => {
    const ref = createRef<GoogleRecaptchaRefAttributes>();
    render(
      <ReCaptcha ref={ref} siteKey={TEST_SITE_KEY} baseUrl={TEST_BASE_URL} />
    );
    const p = ref.current!.getToken('login');
    fireWebViewError();
    await expect(p).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});

describe('ReCaptchaProvider + useReCaptcha', () => {
  it('lets any descendant fetch a token without a ref', async () => {
    let api!: ReCaptchaContextValue;
    function Screen() {
      api = useReCaptcha();
      return <Text>screen</Text>;
    }

    render(
      <ReCaptchaProvider siteKey={TEST_SITE_KEY} baseUrl={TEST_BASE_URL}>
        <Screen />
      </ReCaptchaProvider>
    );

    expect(screen.getByText('screen')).toBeTruthy();
    expect(api.isReady()).toBe(false);

    loadAndReady();
    expect(api.isReady()).toBe(true);

    const p = api.getToken('checkout');
    sendWebViewMessage({ type: 'VERIFY', token: 'provider-token' });
    await expect(p).resolves.toBe('provider-token');
  });

  it('queues a token request made on mount until reCAPTCHA is ready', async () => {
    let tokenPromise!: Promise<string>;
    function Screen() {
      const { getToken } = useReCaptcha();
      useEffect(() => {
        tokenPromise = getToken('mount');
      }, [getToken]);
      return null;
    }

    render(
      <ReCaptchaProvider siteKey={TEST_SITE_KEY} baseUrl={TEST_BASE_URL}>
        <Screen />
      </ReCaptchaProvider>
    );

    loadAndReady();
    sendWebViewMessage({ type: 'VERIFY', token: 'mount-token' });
    await expect(tokenPromise).resolves.toBe('mount-token');
  });

  it('keeps a stable context value across re-renders', () => {
    const seen = new Set<ReCaptchaContextValue>();
    function Screen() {
      seen.add(useReCaptcha());
      return null;
    }
    const tree = (
      <ReCaptchaProvider siteKey={TEST_SITE_KEY} baseUrl={TEST_BASE_URL}>
        <Screen />
      </ReCaptchaProvider>
    );
    const { rerender } = render(tree);
    rerender(tree);
    loadAndReady();
    expect(seen.size).toBe(1);
  });

  it('throws a clear error outside a provider', () => {
    function Orphan() {
      useReCaptcha();
      return null;
    }
    jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Orphan />)).toThrow(/ReCaptchaProvider/);
    (console.error as jest.Mock).mockRestore();
  });
});
